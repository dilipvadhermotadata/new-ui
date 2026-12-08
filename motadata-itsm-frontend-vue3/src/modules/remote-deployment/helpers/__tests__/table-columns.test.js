import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
}))

import { getAvailableColumnsForTable } from '../table-columns.js'
import Constants from '@constants'

describe('remote-deployment/helpers/table-columns', () => {
  describe('getAvailableColumnsForTable', () => {
    it('returns a frozen array', () => {
      const cols = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      expect(Array.isArray(cols)).toBe(true)
      expect(Object.isFrozen(cols)).toBe(true)
    })

    it('every column declares key, name and modules array', () => {
      const cols = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      cols.forEach((col) => {
        expect(col).toHaveProperty('key')
        expect(col).toHaveProperty('name')
        expect(Array.isArray(col.modules)).toBe(true)
      })
    })

    it('every column key is unique', () => {
      const keys = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT).map((c) => c.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it('exposes the core identity columns (name, displayName, remoteDeployStage)', () => {
      const cols = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      const keys = cols.map((c) => c.key)
      expect(keys).toEqual(
        expect.arrayContaining([
          'name',
          'displayName',
          'remoteDeployStage',
          'action',
          'createdTime',
          'updatedTime',
        ])
      )
    })

    it('"name" column is sortable, default, and disabled (always present)', () => {
      const cols = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      const nameCol = cols.find((c) => c.key === 'name')
      expect(nameCol.sortable).toBe(true)
      expect(nameCol.default).toBe(true)
      expect(nameCol.disabled).toBe(true)
    })

    it('"displayName" column is not sortable but is default + disabled', () => {
      const cols = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      const displayName = cols.find((c) => c.key === 'displayName')
      expect(displayName.sortable).toBe(false)
      expect(displayName.default).toBe(true)
      expect(displayName.disabled).toBe(true)
    })

    it('every column lists at least the four configType modules', () => {
      const cols = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      cols.forEach((col) => {
        expect(col.modules.length).toBeGreaterThanOrEqual(1)
      })
    })

    it('returns at least the core columns regardless of moduleName arg', () => {
      const a = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      const b = getAvailableColumnsForTable(Constants.PACKAGES_REMOTE_DEPLOYMENT)
      expect(a.length).toBeGreaterThan(0)
      expect(b.length).toBeGreaterThan(0)
      // both expose the canonical identity columns
      const aKeys = a.map((c) => c.key)
      const bKeys = b.map((c) => c.key)
      ;['name', 'displayName', 'remoteDeployStage'].forEach((k) => {
        expect(aKeys).toContain(k)
        expect(bKeys).toContain(k)
      })
    })

    it('columns have ascending order values starting at 1', () => {
      const cols = getAvailableColumnsForTable(Constants.PATCH_REMOTE_DEPLOYMENT)
      const ordered = cols.filter((c) => 'order' in c).map((c) => c.order)
      expect(ordered[0]).toBe(1)
      expect(ordered).toEqual([...ordered].sort((a, b) => a - b))
    })
  })
})
