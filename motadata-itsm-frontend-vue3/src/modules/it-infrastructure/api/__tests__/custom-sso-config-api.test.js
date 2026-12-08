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

vi.mock('@/data/custom-sso-config', () => ({
  transformCustomSsoConfig: (d) => d,
  transformCustomSsoConfigForServer: (d) => d,
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

import api from '@/api'
import {
  searchCustomSsoConfigApi,
  createCustomSsoConfigApi,
  updateCustomSsoConfigApi,
  deleteCustomSsoConfigApi,
  getCustomSsoConfigMappingSupportedDataApi,
} from '../custom-sso-config-api.js'

describe('custom-sso-config-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  it('searchCustomSsoConfigApi calls POST customsso/config/search/byqual', async () => {
    await searchCustomSsoConfigApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      'customsso/config/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('createCustomSsoConfigApi calls POST customsso/config', async () => {
    await createCustomSsoConfigApi({ name: 'Test' })
    expect(api.post).toHaveBeenCalledWith(
      'customsso/config',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('updateCustomSsoConfigApi calls PATCH customsso/config/{id}', async () => {
    await updateCustomSsoConfigApi({ id: 42, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      'customsso/config/42',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('deleteCustomSsoConfigApi calls DELETE customsso/config/{id}', async () => {
    await deleteCustomSsoConfigApi(99)
    expect(api.delete).toHaveBeenCalledWith('customsso/config/99', expect.any(Object))
  })

  it('getCustomSsoConfigMappingSupportedDataApi calls GET customsso/config/{id}/supporteddata', async () => {
    await getCustomSsoConfigMappingSupportedDataApi('google')
    expect(api.get).toHaveBeenCalledWith('customsso/config/google/supporteddata')
  })

  it('searchCustomSsoConfigApi with name filter builds qualifications', async () => {
    await searchCustomSsoConfigApi({ name: 'TestSSO' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      'customsso/config/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('searchCustomSsoConfigApi with ids filter builds qualifications', async () => {
    await searchCustomSsoConfigApi({ ids: [1, 2] }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      'customsso/config/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('searchCustomSsoConfigApi with no limit uses default size 1000', async () => {
    await searchCustomSsoConfigApi({}, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('searchCustomSsoConfigApi with no offset defaults to 0', async () => {
    await searchCustomSsoConfigApi({}, 10)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.offset).toBe(0)
  })

  it('searchCustomSsoConfigApi returns empty items when objectList is absent', async () => {
    api.post.mockResolvedValue({ totalCount: 0 })
    const result = await searchCustomSsoConfigApi({}, 10, 0)
    expect(result.items).toEqual([])
  })

  it('searchCustomSsoConfigApi maps objectList items via transformCustomSsoConfig', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
    const result = await searchCustomSsoConfigApi({}, 10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })
})
