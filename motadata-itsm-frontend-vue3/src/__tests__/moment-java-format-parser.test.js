import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('moment', () => {
  const momentInstance = {
    format: vi.fn((fmt) => `formatted:${fmt}`),
  }
  const momentFn = Object.assign(
    vi.fn(() => momentInstance),
    {
      fn: {},
    }
  )
  return { default: momentFn }
})

import init from '@src/moment-java-format-parser'
import moment from 'moment'

describe('moment-java-format-parser', () => {
  describe('init function', () => {
    it('exports a function', () => {
      expect(typeof init).toBe('function')
    })

    it('throws when called with null/undefined', () => {
      expect(() => init(null)).toThrow(
        'Moment JDateFormatParser Plugin - Cannot find moment.js instance.'
      )
      expect(() => init(undefined)).toThrow(
        'Moment JDateFormatParser Plugin - Cannot find moment.js instance.'
      )
    })

    it('attaches toMomentFormatString to moment.fn', () => {
      expect(typeof moment.fn.toMomentFormatString).toBe('function')
    })

    it('attaches formatWithJDF to moment.fn', () => {
      expect(typeof moment.fn.formatWithJDF).toBe('function')
    })

    it('attaches toJDFString to moment.fn', () => {
      expect(typeof moment.fn.toJDFString).toBe('function')
    })

    it('attaches __translateJavaFormat to moment.fn', () => {
      expect(typeof moment.fn.__translateJavaFormat).toBe('function')
    })
  })

  describe('toMomentFormatString', () => {
    const fn = moment.fn.toMomentFormatString

    it('converts Java "yyyy-MM-dd" to Moment "YYYY-MM-DD"', () => {
      expect(fn('yyyy-MM-dd')).toBe('YYYY-MM-DD')
    })

    it('converts Java "dd/MM/yyyy" to Moment "DD/MM/YYYY"', () => {
      expect(fn('dd/MM/yyyy')).toBe('DD/MM/YYYY')
    })

    it('converts Java "HH:mm:ss" to Moment "HH:mm:ss"', () => {
      expect(fn('HH:mm:ss')).toBe('HH:mm:ss')
    })

    it('converts Java "hh:mm a" to Moment "hh:mm A"', () => {
      expect(fn('hh:mm a')).toBe('hh:mm A')
    })

    it('converts Java "yyyy-MM-dd HH:mm:ss" to Moment format', () => {
      expect(fn('yyyy-MM-dd HH:mm:ss')).toBe('YYYY-MM-DD HH:mm:ss')
    })

    it('converts Java "EEE" (day abbreviation) to Moment "ddd"', () => {
      expect(fn('EEE')).toBe('ddd')
    })

    it('converts Java "EEEE" (full day) to Moment "dddd"', () => {
      expect(fn('EEEE')).toBe('dddd')
    })

    it('converts Java "MMM" (month abbreviation) to Moment "MMM"', () => {
      expect(fn('MMM')).toBe('MMM')
    })

    it('converts Java "MMMM" (full month) to Moment "MMMM"', () => {
      expect(fn('MMMM')).toBe('MMMM')
    })

    it('handles quoted strings (literal text)', () => {
      const result = fn("yyyy-MM-dd'T'HH:mm:ss")
      expect(result).toBe('YYYY-MM-DD[T]HH:mm:ss')
    })

    it('caches converted formats', () => {
      const first = fn('dd-MM-yyyy')
      const second = fn('dd-MM-yyyy')
      expect(first).toBe(second)
    })

    it('converts Java "d" to Moment "D"', () => {
      expect(fn('d')).toBe('D')
    })

    it('converts Java "yy" to Moment "YY"', () => {
      expect(fn('yy')).toBe('YY')
    })

    it('converts Java "S" (milliseconds) to Moment "SSS"', () => {
      expect(fn('S')).toBe('SSS')
    })

    it('converts Java "w" (week) to Moment "W"', () => {
      expect(fn('w')).toBe('W')
    })

    it('converts Java "z" (timezone) to Moment "ZZ"', () => {
      expect(fn('z')).toBe('ZZ')
    })

    it('converts Java "XXX" (ISO timezone) to Moment "Z"', () => {
      expect(fn('XXX')).toBe('Z')
    })
  })

  describe('toJDFString', () => {
    const fn = moment.fn.toJDFString

    it('converts Moment "YYYY-MM-DD" to Java "yyyy-MM-dd"', () => {
      expect(fn('YYYY-MM-DD')).toBe('yyyy-MM-dd')
    })

    it('converts Moment "DD/MM/YYYY" to Java "dd/MM/yyyy"', () => {
      expect(fn('DD/MM/YYYY')).toBe('dd/MM/yyyy')
    })

    it('converts Moment "HH:mm:ss" to Java "HH:mm:ss"', () => {
      expect(fn('HH:mm:ss')).toBe('HH:mm:ss')
    })

    it('converts Moment "ddd" to Java "E"', () => {
      expect(fn('ddd')).toBe('E')
    })

    it('converts Moment "dddd" to Java "EEEE"', () => {
      expect(fn('dddd')).toBe('EEEE')
    })

    it('caches converted formats', () => {
      const first = fn('DD-MM-YYYY')
      const second = fn('DD-MM-YYYY')
      expect(first).toBe(second)
    })

    it('converts Moment "D" to Java "d"', () => {
      expect(fn('D')).toBe('d')
    })

    it('converts Moment "YY" to Java "yy"', () => {
      expect(fn('YY')).toBe('yy')
    })

    it('converts Moment "W" to Java "w"', () => {
      expect(fn('W')).toBe('w')
    })

    it('converts Moment "ZZ" to Java "z"', () => {
      expect(fn('ZZ')).toBe('z')
    })

    it('converts Moment "Z" to Java "XXX"', () => {
      expect(fn('Z')).toBe('XXX')
    })
  })

  describe('__translateJavaFormat (internal)', () => {
    const fn = moment.fn.__translateJavaFormat
    const javaToMoment = {
      d: 'D', dd: 'DD', yyyy: 'YYYY',
    }

    it('translates known tokens', () => {
      expect(fn('dd', javaToMoment)).toBe('DD')
    })

    it('leaves unknown tokens unchanged', () => {
      expect(fn('-', javaToMoment)).toBe('-')
    })

    it('translates a composite format string', () => {
      expect(fn('dd-yyyy', javaToMoment)).toBe('DD-YYYY')
    })

    it('handles empty string', () => {
      expect(fn('', javaToMoment)).toBe('')
    })
  })

  describe('formatWithJDF', () => {
    it('is a function on moment.fn', () => {
      expect(typeof moment.fn.formatWithJDF).toBe('function')
    })
  })
})
