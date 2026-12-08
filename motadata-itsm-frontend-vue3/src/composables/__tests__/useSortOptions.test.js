import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import { useSortOptions, SORT_TYPE } from '../useSortOptions'

describe('SORT_TYPE constants', () => {
  it('NAME_ASC is name_asc', () => {
    expect(SORT_TYPE.NAME_ASC).toBe('name_asc')
  })

  it('NAME_DESC is name_desc', () => {
    expect(SORT_TYPE.NAME_DESC).toBe('name_desc')
  })

  it('DEFAULT is default', () => {
    expect(SORT_TYPE.DEFAULT).toBe('default')
  })
})

describe('useSortOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('sortOptions', () => {
    it('returns three options', () => {
      const { sortOptions } = useSortOptions()
      expect(sortOptions.value).toHaveLength(3)
    })

    it('first option key is NAME_ASC', () => {
      const { sortOptions } = useSortOptions()
      expect(sortOptions.value[0].key).toBe(SORT_TYPE.NAME_ASC)
    })

    it('second option key is NAME_DESC', () => {
      const { sortOptions } = useSortOptions()
      expect(sortOptions.value[1].key).toBe(SORT_TYPE.NAME_DESC)
    })

    it('third option key is DEFAULT', () => {
      const { sortOptions } = useSortOptions()
      expect(sortOptions.value[2].key).toBe(SORT_TYPE.DEFAULT)
    })

    it('each option has a text property', () => {
      const { sortOptions } = useSortOptions()
      sortOptions.value.forEach((opt) => {
        expect(opt).toHaveProperty('text')
        expect(opt.text).toBeTruthy()
      })
    })
  })

  describe('getSortBy', () => {
    it('returns -name for NAME_ASC', () => {
      const { getSortBy } = useSortOptions()
      expect(getSortBy(SORT_TYPE.NAME_ASC)).toBe('-name')
    })

    it('returns name for NAME_DESC', () => {
      const { getSortBy } = useSortOptions()
      expect(getSortBy(SORT_TYPE.NAME_DESC)).toBe('name')
    })

    it('returns undefined for DEFAULT', () => {
      const { getSortBy } = useSortOptions()
      expect(getSortBy(SORT_TYPE.DEFAULT)).toBeUndefined()
    })

    it('returns undefined for unknown sort type', () => {
      const { getSortBy } = useSortOptions()
      expect(getSortBy('unknown')).toBeUndefined()
    })
  })
})
