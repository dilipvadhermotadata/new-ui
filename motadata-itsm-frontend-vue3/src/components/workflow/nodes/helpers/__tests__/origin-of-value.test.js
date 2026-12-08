import { describe, it, expect } from 'vitest'
import { originOfValue } from '../origin-of-value'

describe('originOfValue', () => {
  it('classifies expressions before references', () => {
    expect(originOfValue({ expression: 'a + b' })).toBe('expression')
    expect(originOfValue('$.ExpressionValueRest.{{x}}')).toBe('expression')
    expect(originOfValue('  #{{x}}')).toBe('expression')
  })

  it('classifies references, including array-wrapped ones', () => {
    expect(originOfValue('$.ReferenceValueRest.{{node-trigger-1.subject}}')).toBe('reference')
    expect(originOfValue(['$.ReferenceValueRest.{{node-trigger-1.subject}}'])).toBe('reference')
  })

  it('falls back to direct', () => {
    expect(originOfValue('plain text')).toBe('direct')
    expect(originOfValue(undefined)).toBe('direct')
    expect(originOfValue(null)).toBe('direct')
    expect(originOfValue([])).toBe('direct')
  })
})
