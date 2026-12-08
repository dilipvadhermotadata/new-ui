import { describe, it, expect, vi } from 'vitest'
import { useImportFilter } from '../useImportFilter'

const importFilter = { fileName: 'hosts.csv', qualifications: [{ type: 'imported' }] }

describe('useImportFilter', () => {
  it('stores the filter, refreshes the list and resolves once the tracked fetch settles', async () => {
    const filter = useImportFilter()
    const refreshList = vi.fn()
    let settled = false

    filter.applyImportFilter(importFilter, refreshList).then(() => (settled = true))
    expect(filter.importFilter.value).toEqual(importFilter)
    expect(refreshList).toHaveBeenCalledTimes(1)
    await Promise.resolve()
    expect(settled).toBe(false)

    await filter.trackFetch(Promise.resolve({ items: [] }))
    await Promise.resolve()
    expect(settled).toBe(true)
  })

  it('refreshes through the list refresh it was created with when none is passed', () => {
    const refreshList = vi.fn()
    const filter = useImportFilter(refreshList)

    filter.applyImportFilter(importFilter)
    expect(filter.importFilter.value).toEqual(importFilter)
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('passes criterias through untouched until a filter is applied', () => {
    const filter = useImportFilter()
    const criterias = { quals: [{ type: 'search' }] }
    expect(filter.withFilter(criterias)).toBe(criterias)
  })

  it('adds the imported qualifications once applied, and drops them when cleared', () => {
    const filter = useImportFilter()
    filter.applyImportFilter(importFilter, vi.fn())
    expect(JSON.stringify(filter.withFilter({ quals: [] }))).toContain('imported')

    filter.applyImportFilter(null, vi.fn())
    const criterias = { quals: [] }
    expect(filter.withFilter(criterias)).toBe(criterias)
  })
})
