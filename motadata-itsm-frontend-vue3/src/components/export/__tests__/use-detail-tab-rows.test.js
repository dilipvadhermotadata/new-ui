import { describe, it, expect } from 'vitest'
import { useDetailTabRows, hasSearchCriteria } from '../use-detail-tab-rows'

describe('useDetailTabRows', () => {
  it('starts out with no rows', () => {
    expect(useDetailTabRows().hasRows.value).toBe(false)
  })

  it('turns on when an unfiltered fetch returns rows', () => {
    const { hasRows, trackRows } = useDetailTabRows()
    trackRows({ items: [{ id: 1 }], total: 1 })
    expect(hasRows.value).toBe(true)
  })

  it('turns off when an unfiltered fetch returns nothing', () => {
    const { hasRows, trackRows } = useDetailTabRows()
    trackRows({ items: [{ id: 1 }] })
    trackRows({ items: [] })
    expect(hasRows.value).toBe(false)
  })

  it('stays on when a FILTERED fetch returns nothing', () => {
    const { hasRows, trackRows } = useDetailTabRows()
    trackRows({ items: [{ id: 1 }] })
    trackRows({ items: [] }, { filtered: true })
    expect(hasRows.value).toBe(true)
  })

  it('a filtered fetch with matches can still turn it on', () => {
    const { hasRows, trackRows } = useDetailTabRows()
    trackRows({ items: [{ id: 1 }] }, { filtered: true })
    expect(hasRows.value).toBe(true)
  })

  it('treats a missing or malformed payload as no rows', () => {
    const { hasRows, trackRows } = useDetailTabRows()
    trackRows(undefined)
    expect(hasRows.value).toBe(false)
    trackRows({})
    expect(hasRows.value).toBe(false)
    trackRows(null)
    expect(hasRows.value).toBe(false)
  })

  it('returns the payload untouched so it can be chained', () => {
    const { trackRows } = useDetailTabRows()
    const payload = { items: [{ id: 9 }], total: 1 }
    expect(trackRows(payload)).toBe(payload)
    expect(trackRows(undefined)).toBeUndefined()
  })
})

describe('hasSearchCriteria', () => {
  it('is false for no criteria at all', () => {
    expect(hasSearchCriteria(undefined)).toBe(false)
    expect(hasSearchCriteria({})).toBe(false)
    expect(hasSearchCriteria({ quals: [] })).toBe(false)
  })

  it('is true once the search bar contributed a qualification', () => {
    expect(hasSearchCriteria({ quals: [{ paramName: 'name' }] })).toBe(true)
  })
})
