import { describe, it, expect } from 'vitest'
import {
  fieldFilterOptions,
  isEmptyFieldValue,
  matchesFieldFilter,
  formFieldRequired,
} from '@/composables/useFieldFilter'

describe('useFieldFilter', () => {
  it('lists the four options in order, translated', () => {
    expect(fieldFilterOptions((k) => k).map((o) => o.key)).toEqual([
      'all',
      'empty',
      'filled',
      'required',
    ])
  })

  it.each([undefined, null, '', '   ', '---', 0, NaN, [], {}])('treats %j as empty', (v) => {
    expect(isEmptyFieldValue(v)).toBe(true)
  })

  it.each([false, true, 1, -1, 'x', [0], { a: 1 }, new Date(0)])('treats %j as filled', (v) => {
    expect(isEmptyFieldValue(v)).toBe(false)
  })

  it('matches by filter key, with required independent of the value', () => {
    expect(matchesFieldFilter('all', { value: undefined, required: false })).toBe(true)
    expect(matchesFieldFilter('empty', { value: [], required: true })).toBe(true)
    expect(matchesFieldFilter('filled', { value: [], required: true })).toBe(false)
    expect(matchesFieldFilter('required', { value: 'set', required: false })).toBe(false)
    expect(matchesFieldFilter('required', { value: undefined, required: true })).toBe(true)
  })

  it('reads the asterisk off the form definition by paramName or id, into sections', () => {
    const fields = [
      { id: 1, paramName: 'subject', required: true },
      {
        type: 'section',
        fields: [
          { id: 2, required: false },
          { id: 3, required: true },
        ],
      },
    ]
    expect(formFieldRequired(fields, 'subject')).toBe(true)
    expect(formFieldRequired(fields, 3)).toBe(true)
    expect(formFieldRequired(fields, 2)).toBe(false)
    expect(formFieldRequired(fields, 'missing')).toBe(false)
    expect(formFieldRequired(undefined, 'subject')).toBe(false)
  })
})
