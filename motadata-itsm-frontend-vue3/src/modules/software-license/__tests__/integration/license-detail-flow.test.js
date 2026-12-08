/**
 * Test type: Integration (cross-cutting flow)
 * Real units: software-license-api.js + license-type helper
 * Mocked boundary: HTTP client + data transformers
 *
 * Verifies that GET → license type lookup → countbox-visibility decisions
 * remain consistent across the api layer and the helper that the detail/secondary-row
 * uses to decide which count tiles to render.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@data/software-license', () => ({
  transformSoftwareLicense: vi.fn((i) => ({ ...i, _lic: true })),
  transformSoftwareLicenseForServer: vi.fn((i) => ({ ...i, _server: true })),
}))

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((i) => ({ ...i, _asset: true })),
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
  getSoftwareLicenseApi,
  updateSoftwareLicenseApi,
  searchSoftwareLicenseInstallationApi,
} from '@modules/software-license/software-license-api'
import {
  getAvailableCountForLicenseType,
  licenseTypeSystemNameMap,
} from '@modules/software-license/helpers/license-type'

describe('License detail flow — api + license-type integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('GET license + helper resolves to all three count types for SINGLE_MACHINE', async () => {
    api.get.mockResolvedValueOnce({
      id: 7,
      licenceTypeId: 1,
    })
    const license = await getSoftwareLicenseApi(7)
    expect(license._lic).toBe(true)
    const counts = getAvailableCountForLicenseType(licenseTypeSystemNameMap.SINGLE_MACHINE)
    expect(counts).toEqual(['allocation', 'purchase', 'installation'])
  })

  it('UNLIMITED_MACHINES resolves to no count tiles regardless of api response', async () => {
    api.get.mockResolvedValueOnce({ id: 7 })
    await getSoftwareLicenseApi(7)
    expect(getAvailableCountForLicenseType(licenseTypeSystemNameMap.UNLIMITED_MACHINES)).toEqual([])
  })

  it('UPDATE flow transforms payload and response correctly', async () => {
    api.patch.mockResolvedValueOnce({ id: 7, displayName: 'Updated' })
    const result = await updateSoftwareLicenseApi({ id: 7, displayName: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/asset/softwareLicense/7',
      expect.objectContaining({ _server: true }),
      expect.any(Object)
    )
    expect(result._lic).toBe(true)
  })

  it('Installation search wires resourceId into the URL', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await searchSoftwareLicenseInstallationApi(7, undefined, 25, 0, {
      filter: 'license',
    })
    expect(api.post).toHaveBeenCalledWith(
      '/asset/softwareLicense/installation/7/search/byqual',
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ filter: 'license' }),
      })
    )
    expect(result.items[0]._asset).toBe(true)
  })

  it('Single User license resolves to allocation+purchase only (no installation)', () => {
    expect(getAvailableCountForLicenseType(licenseTypeSystemNameMap.SINGLE_USER)).toEqual([
      'allocation',
      'purchase',
    ])
  })
})
