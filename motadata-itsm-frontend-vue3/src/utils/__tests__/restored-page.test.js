import { describe, it, expect } from 'vitest'

import { restoredPageFrom } from '../restored-page'

describe('restoredPageFrom', () => {
  it('returns the stored current page', () => {
    expect(restoredPageFrom({ current: 4 })).toBe(4)
  })

  it('returns page 1 when nothing is stored', () => {
    expect(restoredPageFrom({})).toBe(1)
  })

  it.each([[null], [undefined]])('returns page 1 for %s page data', (pageData) => {
    expect(restoredPageFrom(pageData)).toBe(1)
  })

  it('returns page 1 when current is 0, since there is no page zero', () => {
    expect(restoredPageFrom({ current: 0 })).toBe(1)
  })

  it.each([[null], [undefined], [''], [NaN], [false]])(
    'returns page 1 when current is the falsy value %s',
    (current) => {
      expect(restoredPageFrom({ current })).toBe(1)
    }
  )

  it('ignores other keys in the stored page data', () => {
    expect(restoredPageFrom({ current: 3, pageSize: 50, total: 900 })).toBe(3)
  })

  it('passes a stored value through without coercing it', () => {
    expect(restoredPageFrom({ current: '5' })).toBe('5')
  })

  it('does not mutate the page data it is given', () => {
    const pageData = { current: 2 }
    restoredPageFrom(pageData)
    expect(pageData).toEqual({ current: 2 })
  })

  it('is safe to call repeatedly with the same object', () => {
    const pageData = { current: 7 }
    expect(restoredPageFrom(pageData)).toBe(7)
    expect(restoredPageFrom(pageData)).toBe(7)
  })
})
