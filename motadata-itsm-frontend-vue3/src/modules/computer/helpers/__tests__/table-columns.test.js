/**
 * Test type: Unit (pure helper)
 * Covers: table-columns.js column definitions and renderers
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    PACKAGES_COMPUTERS: 'packages_computers',
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { getAvailableColumnsForTable } from '../table-columns'
import Constants from '@constants'

describe('getAvailableColumnsForTable', () => {
  it('returns an array of column definitions', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    expect(Array.isArray(columns)).toBe(true)
    expect(columns.length).toBeGreaterThan(0)
  })

  it('returns frozen array', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    expect(Object.isFrozen(columns)).toBe(true)
  })

  it('each column has required properties', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    columns.forEach((col) => {
      expect(col).toHaveProperty('name')
      expect(col).toHaveProperty('key')
      expect(col).toHaveProperty('default')
      expect(col).toHaveProperty('order')
      expect(col).toHaveProperty('modules')
    })
  })

  it('filters columns for PATCH_COMPUTERS module', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    columns.forEach((col) => {
      expect(col.modules).toContain(Constants.PATCH_COMPUTERS)
    })
  })

  it('filters columns for PACKAGES_COMPUTERS module', () => {
    const columns = getAvailableColumnsForTable(Constants.PACKAGES_COMPUTERS)
    columns.forEach((col) => {
      expect(col.modules).toContain(Constants.PACKAGES_COMPUTERS)
    })
  })

  it('PATCH_COMPUTERS includes healthType column', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    const healthCol = columns.find((c) => c.key === 'healthType')
    expect(healthCol).toBeDefined()
    expect(healthCol.modules).toContain(Constants.PATCH_COMPUTERS)
  })

  it('PACKAGES_COMPUTERS includes healthType column', () => {
    const columns = getAvailableColumnsForTable(Constants.PACKAGES_COMPUTERS)
    const healthCol = columns.find((c) => c.key === 'healthType')
    expect(healthCol).toBeDefined()
  })

  it('PATCH_COMPUTERS includes missingPatch column', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    expect(columns.find((c) => c.key === 'missingPatch')).toBeDefined()
  })

  it('PACKAGES_COMPUTERS includes missingPatch column', () => {
    const columns = getAvailableColumnsForTable(Constants.PACKAGES_COMPUTERS)
    expect(columns.find((c) => c.key === 'missingPatch')).toBeDefined()
  })

  it('PATCH_COMPUTERS includes installedPatch column', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    expect(columns.find((c) => c.key === 'installedPatch')).toBeDefined()
  })

  it('PATCH_COMPUTERS includes rebootRequired column', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    expect(columns.find((c) => c.key === 'rebootRequired')).toBeDefined()
  })

  it('tags column is enabled by default at order 24', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    const tagsCol = columns.find((c) => c.key === 'tags')
    expect(tagsCol).toBeDefined()
    expect(tagsCol.default).toBe(true)
    expect(tagsCol.order).toBe(24)
  })

  it('every endpoint list includes a non-sortable lastLoginDate column after lastLoggedInUser', () => {
    ;[
      Constants.PATCH_COMPUTERS,
      Constants.PACKAGES_COMPUTERS,
      Constants.VULN_ENDPOINT_SCOPE,
    ].forEach((moduleName) => {
      const columns = getAvailableColumnsForTable(moduleName)
      const column = columns.find((c) => c.key === 'lastLoginDate')
      expect(column).toBeDefined()
      expect(column.sortable).toBe(false)
      expect(column.order).toBe(columns.find((c) => c.key === 'lastLoggedInUser').order + 1)
    })
  })

  it('PACKAGES_COMPUTERS includes rebootRequired', () => {
    const columns = getAvailableColumnsForTable(Constants.PACKAGES_COMPUTERS)
    expect(columns.find((c) => c.key === 'rebootRequired')).toBeDefined()
  })

  it('returns empty frozen array for unknown module', () => {
    const columns = getAvailableColumnsForTable('unknown_module')
    expect(columns).toEqual([])
    expect(Object.isFrozen(columns)).toBe(true)
  })

  it('both modules share common columns', () => {
    const patchCols = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    const pkgCols = getAvailableColumnsForTable(Constants.PACKAGES_COMPUTERS)
    const commonKeys = [
      'name',
      'hostName',
      'ipAddress',
      'osName',
      'osVersion',
      'servicePack',
      'architecture',
      'remoteOfficeId',
    ]
    commonKeys.forEach((key) => {
      expect(patchCols.find((c) => c.key === key)).toBeDefined()
      expect(pkgCols.find((c) => c.key === key)).toBeDefined()
    })
  })

  it('name column is disabled (not removable)', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    const nameCol = columns.find((c) => c.key === 'name')
    expect(nameCol.disabled).toBe(true)
  })

  it('hostName column is disabled', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    const col = columns.find((c) => c.key === 'hostName')
    expect(col.disabled).toBe(true)
  })

  it('sortable columns have sortable: true', () => {
    const columns = getAvailableColumnsForTable(Constants.PATCH_COMPUTERS)
    const sortableKeys = ['name', 'hostName', 'ipAddress', 'domainName', 'lastRefreshCallTime']
    sortableKeys.forEach((key) => {
      const col = columns.find((c) => c.key === key)
      if (col) {
        expect(col.sortable).toBe(true)
      }
    })
  })
})
