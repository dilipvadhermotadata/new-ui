import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    CURRENT_DATE_TODAY: 'today',
    CURRENT_DATE_VALUE: 'current_date',
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key, count) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@src/filters/datetime', () => ({
  default: vi.fn((value, format, allowTime) => `formatted:${value}:${format}:${allowTime}`),
}))

vi.mock('@src/filters/duration', () => ({
  default: vi.fn((value) => `duration:${value}`),
}))

vi.mock('@src/filters/bytes', () => ({
  default: vi.fn((value, unit) => `bytes:${value}:${unit}`),
}))

vi.mock('@src/filters/hertz', () => ({
  default: vi.fn((value, unit) => `hertz:${value}:${unit}`),
}))

import {
  convertValueForDescription,
  getDropdownItemValue,
  getDropdownItemKeyExist,
  normalizeDropdownOption,
} from '@utils/value'

describe('value utilities', () => {
  describe('convertValueForDescription', () => {
    it('converts datetime type with regular value', () => {
      const result = convertValueForDescription('datetime', '2024-01-01', {
        attributes: { allowTime: true },
      })
      expect(result).toContain('formatted:')
    })

    it('converts datetime type with current date today constant', () => {
      const result = convertValueForDescription('datetime', 'today')
      expect(result).toBe('current_date')
    })

    it('converts datetime type with current date value constant', () => {
      const result = convertValueForDescription('datetime', 'current_date')
      expect(result).toBe('current_date')
    })

    it('converts dateTime type with regular value', () => {
      const result = convertValueForDescription('dateTime', '2024-01-01')
      expect(result).toContain('formatted:')
    })

    it('converts dateTime type with current date constant', () => {
      const result = convertValueForDescription('dateTime', 'today')
      expect(result).toBe('current_date')
    })

    it('converts date type with regular value', () => {
      const result = convertValueForDescription('date', '2024-01-01')
      expect(result).toContain('formatted:')
    })

    it('converts date type with current date constant', () => {
      const result = convertValueForDescription('date', 'today')
      expect(result).toBe('current_date')
    })

    it('converts estimatedTime type', () => {
      const result = convertValueForDescription('estimatedTime', 3600000)
      expect(result).toContain('hours')
    })

    it('converts boolean true to yes', () => {
      const result = convertValueForDescription('boolean', true)
      expect(result).toBe('yes')
    })

    it('converts boolean false to no', () => {
      const result = convertValueForDescription('boolean', false)
      expect(result).toBe('no')
    })

    it('converts tags type to comma separated string', () => {
      const result = convertValueForDescription('tags', ['a', 'b', 'c'])
      expect(result).toBe('a, b, c')
    })

    it('handles null value for tags type', () => {
      const result = convertValueForDescription('tags', null)
      expect(result).toBe('')
    })

    it('converts emails type', () => {
      const result = convertValueForDescription('emails', ['a@b.com', 'c@d.com'])
      expect(result).toBe('a@b.com, c@d.com')
    })

    it('converts checkbox type', () => {
      const result = convertValueForDescription('checkbox', ['opt1', 'opt2'])
      expect(result).toBe('opt1, opt2')
    })

    it('converts multiStringValue type', () => {
      const result = convertValueForDescription('multiStringValue', ['val1', 'val2'])
      expect(result).toBe('val1, val2')
    })

    it('converts bytes type', () => {
      const result = convertValueForDescription('bytes', 1024, { unit: 'KB' })
      expect(result).toContain('bytes:')
    })

    it('converts hertz type', () => {
      const result = convertValueForDescription('hertz', 2400, { unit: 'MHz' })
      expect(result).toContain('hertz:')
    })

    it('converts timePicker type', () => {
      const result = convertValueForDescription('timePicker', 3600)
      expect(result).toContain('duration:')
    })

    it('converts notifyBeforeHours type', () => {
      const result = convertValueForDescription('notifyBeforeHours', {
        value: 2,
        timeUnit: 'hours',
      })
      expect(result).toBe('2 hours')
    })

    it('converts notifyBeforeHours with zero value', () => {
      const result = convertValueForDescription('notifyBeforeHours', {
        value: 0,
        timeUnit: 'hours',
      })
      expect(result).toBe('0 hours')
    })

    it('converts number type with zero value', () => {
      const result = convertValueForDescription('number', 0)
      expect(result).toBe('0')
    })

    it('passes through number type with non-zero value', () => {
      const result = convertValueForDescription('number', 42)
      expect(result).toBe(42)
    })

    it('converts multiSelectDropdown with empty array', () => {
      const result = convertValueForDescription('multiSelectDropdown', [])
      expect(result).toBe('---')
    })

    it('converts multiSelectDropdown with values', () => {
      const result = convertValueForDescription('multiSelectDropdown', ['a', 'b'])
      expect(result).toBe('a, b')
    })

    it('converts duration type', () => {
      const result = convertValueForDescription('duration', 7200)
      expect(result).toContain('duration:')
    })

    it('passes through unknown type', () => {
      const result = convertValueForDescription('unknown', 'hello')
      expect(result).toBe('hello')
    })

    it('uses field attributes for datetime allowTime', () => {
      const result = convertValueForDescription('datetime', '2024-01-01', {
        attributes: { allowTime: false },
      })
      expect(result).toContain('formatted:')
    })

    it('handles datetime with empty field', () => {
      const result = convertValueForDescription('datetime', '2024-01-01', {})
      expect(result).toContain('formatted:')
    })
  })

  describe('getDropdownItemValue', () => {
    it('returns key when item has key property', () => {
      expect(getDropdownItemValue({ key: 'abc', name: 'Test' })).toBe('abc')
    })

    it('returns value when item has value property but no key', () => {
      expect(getDropdownItemValue({ value: 42, name: 'Test' })).toBe(42)
    })

    it('returns id when item has id property but no key or value', () => {
      expect(getDropdownItemValue({ id: 99, name: 'Test' })).toBe(99)
    })

    it('prefers key over value', () => {
      expect(getDropdownItemValue({ key: 'k', value: 'v' })).toBe('k')
    })

    it('prefers value over id', () => {
      expect(getDropdownItemValue({ value: 'v', id: 123 })).toBe('v')
    })

    it('returns undefined when no key/value/id exists', () => {
      expect(getDropdownItemValue({ name: 'Test' })).toBeUndefined()
    })

    it('handles numeric key value', () => {
      expect(getDropdownItemValue({ key: 0 })).toBe(0)
    })

    it('handles empty string key', () => {
      expect(getDropdownItemValue({ key: '' })).toBe('')
    })
  })

  describe('normalizeDropdownOption', () => {
    it('collapses a string to value === label', () => {
      expect(normalizeDropdownOption('Hardware')).toEqual({
        key: 'Hardware',
        value: 'Hardware',
        text: 'Hardware',
      })
    })

    it('keeps value and label separate for { value, text }', () => {
      expect(normalizeDropdownOption({ value: 'Hardware', text: 'Donanım' })).toEqual({
        key: 'Hardware',
        value: 'Hardware',
        text: 'Donanım',
      })
    })

    it('accepts label as an alias for text', () => {
      expect(normalizeDropdownOption({ value: 'Network', label: 'Ağ' })).toEqual({
        key: 'Network',
        value: 'Network',
        text: 'Ağ',
      })
    })

    it('falls back to key when value is absent', () => {
      expect(normalizeDropdownOption({ key: 'Other', text: 'Diğer' })).toEqual({
        key: 'Other',
        value: 'Other',
        text: 'Diğer',
      })
    })

    it('defaults label to the value when no text/label given', () => {
      expect(normalizeDropdownOption({ value: 'Software' })).toEqual({
        key: 'Software',
        value: 'Software',
        text: 'Software',
      })
    })

    it('preserves an empty-string label instead of coalescing to value', () => {
      expect(normalizeDropdownOption({ value: 'X', text: '' })).toEqual({
        key: 'X',
        value: 'X',
        text: '',
      })
    })
  })

  describe('getDropdownItemKeyExist', () => {
    it('returns "key" when item has key property', () => {
      expect(getDropdownItemKeyExist({ key: 'abc' })).toBe('key')
    })

    it('returns "value" when item has value but no key', () => {
      expect(getDropdownItemKeyExist({ value: 42 })).toBe('value')
    })

    it('returns "id" when item has id but no key or value', () => {
      expect(getDropdownItemKeyExist({ id: 99 })).toBe('id')
    })

    it('defaults to "key" when no recognized property exists', () => {
      expect(getDropdownItemKeyExist({ name: 'Test' })).toBe('key')
    })

    it('prefers "key" over "value"', () => {
      expect(getDropdownItemKeyExist({ key: 'k', value: 'v' })).toBe('key')
    })

    it('prefers "value" over "id"', () => {
      expect(getDropdownItemKeyExist({ value: 'v', id: 1 })).toBe('value')
    })
  })
})
