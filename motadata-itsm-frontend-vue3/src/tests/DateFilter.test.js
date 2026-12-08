import { describe, it, expect } from 'vitest'
import { useFilters } from '../filters'

const { datetime } = useFilters()
describe('datetime filter', () => {
  it('returns empty string for null value', () => {
    const result = datetime(null)
    expect(result).toBe('')
  })

  it('returns original value for invalid input', () => {
    const invalidInput = 'no date'
    const result = datetime(invalidInput)
    expect(result).toBe(invalidInput)
  })
})
