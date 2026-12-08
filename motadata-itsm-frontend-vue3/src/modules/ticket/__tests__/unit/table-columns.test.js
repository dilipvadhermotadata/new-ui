import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock translators
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

// Mock lodash maxBy
vi.mock('lodash/maxBy', () => ({
  default: vi.fn((arr, fn) => {
    if (!arr || arr.length === 0) return undefined
    return arr.reduce((max, item) => {
      const val = typeof fn === 'function' ? fn(item) : item[fn]
      const maxVal = typeof fn === 'function' ? fn(max) : max[fn]
      return val > maxVal ? item : max
    })
  }),
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    CMDB: 'cmdb',
    ASSET: 'asset',
    SERVICE_CATALOG: 'servicecatalog',
  },
}))

import { getAvailableColumnsForTable } from '../../helpers/table-columns.js'
import Constants from '@constants'

describe('table-columns', () => {
  describe('getAvailableColumnsForTable', () => {
    it('returns frozen array', () => {
      const result = getAvailableColumnsForTable(Constants.REQUEST, [])
      expect(Object.isFrozen(result)).toBe(true)
    })

    it('returns columns filtered for REQUEST module', () => {
      const columns = getAvailableColumnsForTable(Constants.REQUEST, [])
      expect(columns.length).toBeGreaterThan(0)
      // All returned columns should include REQUEST in their modules
      // (columns don't have modules prop after filter, but they were filtered)
      expect(columns.some((c) => c.key === 'subject')).toBe(true)
      expect(columns.some((c) => c.key === 'statusId')).toBe(true)
      expect(columns.some((c) => c.key === 'priorityId')).toBe(true)
    })

    it('returns columns filtered for CHANGE module', () => {
      const columns = getAvailableColumnsForTable(Constants.CHANGE, [])
      expect(columns.some((c) => c.key === 'changeTypeId')).toBe(true)
      expect(columns.some((c) => c.key === 'riskTypeId')).toBe(true)
      // REQUEST-only columns should not appear
      expect(columns.some((c) => c.key === 'sourceId')).toBe(false)
    })

    it('returns columns filtered for PROBLEM module', () => {
      const columns = getAvailableColumnsForTable(Constants.PROBLEM, [])
      expect(columns.some((c) => c.key === 'natureOfProblem')).toBe(true)
      expect(columns.some((c) => c.key === 'knownError')).toBe(true)
    })

    it('returns columns filtered for RELEASE module', () => {
      const columns = getAvailableColumnsForTable(Constants.RELEASE, [])
      expect(columns.some((c) => c.key === 'releaseTypeId')).toBe(true)
      expect(columns.some((c) => c.key === 'releaseEngineer')).toBe(true)
    })

    it('includes subject column as default and disabled', () => {
      const columns = getAvailableColumnsForTable(Constants.REQUEST, [])
      const subject = columns.find((c) => c.key === 'subject')
      expect(subject.default).toBe(true)
      expect(subject.disabled).toBe(true)
      expect(subject.order).toBe(1)
    })

    it('appends custom field columns after default columns', () => {
      const customFields = [
        { id: 100, title: 'Custom Field 1', inputType: 'text', type: 'text' },
        {
          id: 101,
          title: 'Custom Date',
          inputType: 'datetime',
          type: 'datetime',
        },
      ]
      const columns = getAvailableColumnsForTable(
        Constants.REQUEST,
        customFields
      )
      const custom1 = columns.find((c) => c.key === '100')
      const custom2 = columns.find((c) => c.key === '101')
      expect(custom1).toBeDefined()
      expect(custom1.name).toBe('Custom Field 1')
      expect(custom1.default).toBe(false)
      expect(custom2).toBeDefined()
      expect(custom2.width).toBe('220px') // datetime gets wider width
    })

    it('handles dependent type custom fields with tree property', () => {
      const customFields = [
        {
          id: 200,
          title: 'Dependent',
          inputType: 'dependent',
          type: 'dependent',
          tree: { id: 1, name: 'tree' },
        },
      ]
      const columns = getAvailableColumnsForTable(
        Constants.REQUEST,
        customFields
      )
      const dep = columns.find((c) => c.key === '200')
      expect(dep.tree).toEqual({ id: 1, name: 'tree' })
    })

    it('returns empty array for unknown module', () => {
      const columns = getAvailableColumnsForTable('unknown', [])
      // Only custom fields would be present (none provided)
      expect(columns).toHaveLength(0)
    })

    it('has all default columns with required properties', () => {
      const columns = getAvailableColumnsForTable(Constants.REQUEST, [])
      columns.forEach((col) => {
        expect(col).toHaveProperty('name')
        expect(col).toHaveProperty('key')
        expect(col).toHaveProperty('order')
        expect(typeof col.default).toBe('boolean')
      })
    })

    it('REQUEST module has source and sentiment columns', () => {
      const columns = getAvailableColumnsForTable(Constants.REQUEST, [])
      expect(columns.some((c) => c.key === 'sourceId')).toBe(true)
      expect(columns.some((c) => c.key === 'sentiment')).toBe(true)
    })

    it('CHANGE module has implementer, manager, reviewer columns', () => {
      const columns = getAvailableColumnsForTable(Constants.CHANGE, [])
      expect(columns.some((c) => c.key === 'changeImplementor')).toBe(true)
      expect(columns.some((c) => c.key === 'changeManager')).toBe(true)
      expect(columns.some((c) => c.key === 'changeReviewer')).toBe(true)
    })
  })
})
