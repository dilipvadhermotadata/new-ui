import { describe, it, expect } from 'vitest'

import {
  availableValueType,
  transformValueType,
  transformValueTypeForServer,
  clearValueForCustomField,
} from '@data/value-type'

describe('value-type.js', () => {
  describe('availableValueType', () => {
    it('has expected type mappings', () => {
      expect(availableValueType.string).toBe('StringValueRest')
      expect(availableValueType.boolean).toBe('BooleanValueRest')
      expect(availableValueType.long).toBe('LongValueRest')
      expect(availableValueType.enum).toBe('EnumValueRest')
      expect(availableValueType.attachment).toBe('AttachmentValueRest')
      expect(availableValueType.time).toBe('TimeValueRest')
    })
  })

  describe('transformValueType', () => {
    it('returns undefined for falsy input', () => {
      expect(transformValueType(null)).toBeUndefined()
      expect(transformValueType(undefined)).toBeUndefined()
    })

    it('transforms string value', () => {
      const result = transformValueType({ type: 'StringValueRest', value: 'hello' })
      expect(result.value).toBe('hello')
      expect(result.valueType).toBe('string')
    })

    it('transforms long value', () => {
      const result = transformValueType({ type: 'LongValueRest', value: 42 })
      expect(result.value).toBe(42)
      expect(result.valueType).toBe('long')
    })

    it('transforms time value with timeUnit', () => {
      const result = transformValueType({
        type: 'TimeValueRest',
        timeUnit: 'hours',
        value: 24,
      })
      expect(result.valueType).toBe('time')
      expect(result.value.timeUnit).toBe('hours')
      expect(result.value.value).toBe(24)
    })

    it('throws for unknown type', () => {
      expect(() => transformValueType({ type: 'UnknownRest', value: 1 })).toThrow(
        'type is not defined'
      )
    })
  })

  describe('transformValueTypeForServer', () => {
    it('transforms string for server', () => {
      const result = transformValueTypeForServer('string', 'hello')
      expect(result.value.type).toBe('StringValueRest')
      expect(result.value.value).toBe('hello')
    })

    it('auto-wraps array to list type', () => {
      const result = transformValueTypeForServer('long', [1, 2])
      expect(result.value.type).toBe('ListLongValueRest')
    })

    it('unwraps non-array from list type', () => {
      const result = transformValueTypeForServer('listLong', 5)
      expect(result.value.type).toBe('LongValueRest')
    })

    it('handles big_string conversion', () => {
      const result = transformValueTypeForServer('big_string', 'text')
      expect(result.value.type).toBe('BigStringValueRest')
    })

    it('handles time type', () => {
      const result = transformValueTypeForServer('time', { timeUnit: 'hours', value: 24 })
      expect(result.value.type).toBe('TimeValueRest')
      expect(result.value.timeUnit).toBe('hours')
    })

    it('handles field type with custom field', () => {
      const result = transformValueTypeForServer('field', '123')
      expect(result.value.type).toBe('FieldValueRest')
      expect(result.value.customField).toBe(true)
    })

    it('handles field type with system field', () => {
      const result = transformValueTypeForServer('field', 'statusId')
      expect(result.value.customField).toBe(false)
    })

    it('handles enum type', () => {
      const result = transformValueTypeForServer('enum', 'open')
      expect(result.value.type).toBe('EnumValueRest')
      expect(result.value.value).toBe('open')
    })

    it('handles boolean string "true"', () => {
      const result = transformValueTypeForServer('boolean', 'true')
      expect(result.value.value).toBe(true)
    })

    it('handles boolean string "false"', () => {
      const result = transformValueTypeForServer('boolean', 'false')
      expect(result.value.value).toBe(false)
    })

    it('throws for unknown type', () => {
      expect(() => transformValueTypeForServer('unknown', 'val')).toThrow('is not allowed')
    })
  })

  describe('clearValueForCustomField', () => {
    it('returns 0 for number', () => {
      expect(clearValueForCustomField('number')).toBe(0)
    })

    it('returns 0 for datetime', () => {
      expect(clearValueForCustomField('datetime')).toBe(0)
    })

    it('returns 0 for dependent', () => {
      expect(clearValueForCustomField('dependent')).toBe(0)
    })

    it('returns an empty string for url, which is a text value (ACF_001)', () => {
      expect(clearValueForCustomField('url')).toBe('')
    })

    it('returns 0 for currency, the same as a number field', () => {
      expect(clearValueForCustomField('currency')).toBe(0)
    })

    it('returns [] for checkbox', () => {
      expect(clearValueForCustomField('checkbox')).toEqual([])
    })

    it('returns [] for multiSelectDropdown', () => {
      expect(clearValueForCustomField('multiSelectDropdown')).toEqual([])
    })

    it('returns empty string for text types', () => {
      expect(clearValueForCustomField('radio')).toBe('')
      expect(clearValueForCustomField('dropdown')).toBe('')
      expect(clearValueForCustomField('textarea')).toBe('')
      expect(clearValueForCustomField('text')).toBe('')
    })

    it('returns false for boolean', () => {
      expect(clearValueForCustomField('boolean')).toBe(false)
    })

    it('returns null for unknown type', () => {
      expect(clearValueForCustomField('unknown')).toBeNull()
    })
  })
})
