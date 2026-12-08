/**
 * Test type: Integration (cross-cutting flow)
 * Real units: software-license-api.js + table-columns helper
 * Mocked boundary: HTTP client + data transformers (so we exercise the real
 * URL-building / qualification merge logic alongside the column generator).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((i) => ({ ...i, _asset: true })),
}))

vi.mock('@data/software-license', () => ({
  transformSoftwareLicense: vi.fn((i) => ({ ...i, _lic: true })),
  transformSoftwareLicenseForServer: vi.fn((i) => ({ ...i, _server: true })),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ _flat: true, q })),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

import {
  searchByQualApi,
  addSoftwareLicenseApi,
  deleteSoftwareLicenseApi,
} from '@modules/software-license/software-license-api'
import { getAvailableColumnsForTable } from '@modules/software-license/helpers/table-columns'

describe('License list flow — api + table-columns integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('produces default columns whose keys match what the API can sort by', () => {
    const cols = getAvailableColumnsForTable()
    const sortableKeys = cols.filter((c) => c.sortable).map((c) => c.key)
    // The columns marked sortable are sent to searchByQualApi as sort_by
    expect(sortableKeys).toEqual(expect.arrayContaining(['name', 'displayName', 'expiryDate', 'purchaseCount']))
  })

  it('end-to-end: list-page issues searchByQualApi with sort_by from a column', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const cols = getAvailableColumnsForTable()
    const sortable = cols.find((c) => c.key === 'name')
    const result = await searchByQualApi(undefined, 25, 0, sortable.key)
    expect(api.post).toHaveBeenCalledWith(
      '/asset/softwareLicense/search/byqual',
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ sort_by: 'name' }),
      })
    )
    expect(result.items[0]._lic).toBe(true)
  })

  it('end-to-end: add then delete uses transformer + DELETE endpoint', async () => {
    api.post.mockResolvedValueOnce({ id: 5 })
    const created = await addSoftwareLicenseApi({ name: 'L', displayName: 'License' })
    expect(api.post).toHaveBeenCalledWith(
      '/asset/softwareLicense',
      expect.objectContaining({ _server: true }),
      expect.any(Object)
    )
    expect(created._lic).toBe(true)

    api.delete.mockResolvedValueOnce({})
    await deleteSoftwareLicenseApi(5)
    expect(api.delete).toHaveBeenCalledWith(
      '/asset/softwareLicense/5',
      expect.any(Object)
    )
  })

  it('custom field columns appended after defaults retain higher order numbers', () => {
    const cols = getAvailableColumnsForTable([
      { id: 100, title: 'Vendor SKU', inputType: 'text', type: 'text' },
    ])
    const customCol = cols.find((c) => c.key === '100')
    const lastDefault = cols
      .filter((c) => c.default)
      .reduce((max, c) => (c.order > max ? c.order : max), 0)
    expect(customCol.order).toBeGreaterThan(lastDefault)
  })
})
