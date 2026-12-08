import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@/data/sso-config', () => ({
  transformSsoConfig: (d) => d,
  transformSsoConfigForServer: (d) => d,
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

import api from '@/api'
import {
  searchSsoConfigApi,
  createSsoConfigApi,
  updateSsoConfigApi,
  deleteSsoConfigApi,
  getSsoPreferenceApi,
  updateSsoPreferenceApi,
  getSsoConfigMappingSupportedDataApi,
} from '../sso-config-api.js'

describe('sso-config-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    api.get.mockResolvedValue({ ssoMappingDetails: [] })
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  it('searchSsoConfigApi calls POST /ssoConfig/search/byqual', async () => {
    await searchSsoConfigApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ssoConfig/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('createSsoConfigApi calls POST /ssoConfig', async () => {
    await createSsoConfigApi({ name: 'SSO1' })
    expect(api.post).toHaveBeenCalledWith('/ssoConfig', expect.any(Object), expect.any(Object))
  })

  it('updateSsoConfigApi calls PATCH /ssoConfig/{id}', async () => {
    await updateSsoConfigApi({ id: 12, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/ssoConfig/12',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('deleteSsoConfigApi calls DELETE /ssoConfig/{id}', async () => {
    await deleteSsoConfigApi(12)
    expect(api.delete).toHaveBeenCalledWith('/ssoConfig/12', expect.any(Object))
  })

  it('getSsoPreferenceApi calls GET /ssopreference', async () => {
    await getSsoPreferenceApi()
    expect(api.get).toHaveBeenCalledWith('/ssopreference')
  })

  it('updateSsoPreferenceApi calls PATCH /ssopreference', async () => {
    await updateSsoPreferenceApi({ defaultSso: true })
    expect(api.patch).toHaveBeenCalledWith(
      '/ssopreference',
      { defaultSso: true },
      expect.any(Object)
    )
  })

  it('getSsoConfigMappingSupportedDataApi calls GET /ssoconfig/supporteddata', async () => {
    await getSsoConfigMappingSupportedDataApi()
    expect(api.get).toHaveBeenCalledWith('/ssoconfig/supporteddata')
  })

  it('getSsoConfigMappingSupportedDataApi returns ssoMappingDetails array', async () => {
    api.get.mockResolvedValue({ ssoMappingDetails: [{ id: 1 }] })
    const result = await getSsoConfigMappingSupportedDataApi()
    expect(result).toEqual([{ id: 1 }])
  })

  it('getSsoConfigMappingSupportedDataApi returns empty array when ssoMappingDetails absent', async () => {
    api.get.mockResolvedValue({})
    const result = await getSsoConfigMappingSupportedDataApi()
    expect(result).toEqual([])
  })

  it('searchSsoConfigApi with name filter builds qualifications', async () => {
    await searchSsoConfigApi({ name: 'MySSO' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ssoConfig/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('searchSsoConfigApi with ids filter builds qualifications', async () => {
    await searchSsoConfigApi({ ids: [1, 2] }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ssoConfig/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('searchSsoConfigApi with no limit uses default size 1000', async () => {
    await searchSsoConfigApi({}, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('searchSsoConfigApi with no offset defaults to 0', async () => {
    await searchSsoConfigApi({}, 10)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.offset).toBe(0)
  })

  it('searchSsoConfigApi returns mapped items when objectList is present', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
    const result = await searchSsoConfigApi({}, 10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('searchSsoConfigApi returns empty items when objectList is absent', async () => {
    api.post.mockResolvedValue({ totalCount: 0 })
    const result = await searchSsoConfigApi({}, 10, 0)
    expect(result.items).toEqual([])
  })
})
