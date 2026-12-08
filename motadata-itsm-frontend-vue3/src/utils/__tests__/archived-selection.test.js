import { describe, it, expect } from 'vitest'
import { isMissingCustomField } from '@utils/archived-selection'

const options = [{ value: 'status' }, { value: '100' }, { value: 'ref', isArchivedField: true }]

describe('isMissingCustomField', () => {
  it.each([undefined, null, {}, { qualification: '', operandType: 'customField' }])(
    'is false without a qualification: %o',
    (condition) => {
      expect(isMissingCustomField(condition, options)).toBe(false)
    }
  )

  it('is true for a custom field absent from the options', () => {
    expect(
      isMissingCustomField({ qualification: '999', operandType: 'customField' }, options)
    ).toBe(true)
  })

  it('is false for a custom field still in the options', () => {
    expect(
      isMissingCustomField({ qualification: '100', operandType: 'customField' }, options)
    ).toBe(false)
  })

  it('is false for a missing standard field', () => {
    expect(isMissingCustomField({ qualification: 'gone', operandType: 'property' }, options)).toBe(
      false
    )
  })

  // Options that are still loading cannot prove that a field was deleted.
  it.each([[[]], [undefined], [null]])('is false while the options are %o', (empty) => {
    expect(isMissingCustomField({ qualification: '999', operandType: 'customField' }, empty)).toBe(
      false
    )
  })

  it('is true for an option flagged as archived, whatever the operand type', () => {
    expect(isMissingCustomField({ qualification: 'ref' }, options)).toBe(true)
  })
})
