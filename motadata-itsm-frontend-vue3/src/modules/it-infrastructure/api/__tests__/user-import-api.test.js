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

vi.mock('@/data/user-import-configurations', () => ({
  transformSsoUserImportConfigurations: (d) => d,
  transformSsoUserImportConfigurationsForServer: (d) => d,
  transformSsoUserImportHistory: (d) => d,
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

vi.mock('../config', () => ({ default: { translationKey: 'it_infrastructure' } }))

import api from '@/api'
import {
  searchSsoUserImportConfigurationsApi,
  createSsoUserImportConfigurationsApi,
  getSsoUserImportConfigurationsApi,
  updateSsoUserImportConfigurationsApi,
  getSsoUserImportSupportedMappingFieldsApi,
  deleteSsoUserImportConfigurationsApi,
  getSsoUserImportHistoryApi,
  toggleSsoUserImportConfigurationsApi,
  getImportUserApi,
  testSsoUserImportConfigurationApi,
} from '../user-import-api.js'

describe('user-import-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  it('searchSsoUserImportConfigurationsApi calls POST /ssoimportuserconfig/search/byqual', async () => {
    await searchSsoUserImportConfigurationsApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ssoimportuserconfig/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('createSsoUserImportConfigurationsApi calls POST /ssoimportuserconfig', async () => {
    await createSsoUserImportConfigurationsApi({ name: 'Import1' })
    expect(api.post).toHaveBeenCalledWith(
      '/ssoimportuserconfig',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getSsoUserImportConfigurationsApi calls GET /ssoimportuserconfig/{id}', async () => {
    await getSsoUserImportConfigurationsApi({ id: 20 })
    expect(api.get).toHaveBeenCalledWith('/ssoimportuserconfig/20')
  })

  it('updateSsoUserImportConfigurationsApi calls PATCH /ssoimportuserconfig/{id}', async () => {
    await updateSsoUserImportConfigurationsApi({ id: 20, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/ssoimportuserconfig/20',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getSsoUserImportSupportedMappingFieldsApi calls GET /ssoimportuserconfig/{provider}/supporteddata', async () => {
    await getSsoUserImportSupportedMappingFieldsApi('azure')
    expect(api.get).toHaveBeenCalledWith(
      '/ssoimportuserconfig/azure/supporteddata',
      expect.any(Object)
    )
  })

  it('getSsoUserImportSupportedMappingFieldsApi with getOptions calls GET /ssoimportuserconfig/{provider}/mapping/supporteddata', async () => {
    await getSsoUserImportSupportedMappingFieldsApi('azure', true)
    expect(api.get).toHaveBeenCalledWith(
      '/ssoimportuserconfig/azure/mapping/supporteddata',
      expect.any(Object)
    )
  })

  it('deleteSsoUserImportConfigurationsApi calls DELETE /ssoimportuserconfig/{id}', async () => {
    await deleteSsoUserImportConfigurationsApi(20)
    expect(api.delete).toHaveBeenCalledWith('/ssoimportuserconfig/20', expect.any(Object))
  })

  it('getSsoUserImportHistoryApi calls POST /ssoimport/{refId}/progress/search/byqual', async () => {
    await getSsoUserImportHistoryApi(5, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ssoimport/5/progress/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('toggleSsoUserImportConfigurationsApi calls PATCH /ssoimportuserconfig/{id}', async () => {
    await toggleSsoUserImportConfigurationsApi(20, true)
    expect(api.patch).toHaveBeenCalledWith(
      '/ssoimportuserconfig/20',
      { disabled: true },
      expect.any(Object)
    )
  })

  it('getImportUserApi calls GET /ssoimportuserconfig/{provider}/{id}/importuser', async () => {
    await getImportUserApi('azure', 20)
    expect(api.get).toHaveBeenCalledWith('/ssoimportuserconfig/azure/20/importuser')
  })

  it('testSsoUserImportConfigurationApi calls POST /ssoimportuserconfig/{provider}/testconnection', async () => {
    await testSsoUserImportConfigurationApi('azure', { id: 20 })
    expect(api.post).toHaveBeenCalledWith(
      '/ssoimportuserconfig/azure/testconnection',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('searchSsoUserImportConfigurationsApi with name filter builds qualifications', async () => {
    await searchSsoUserImportConfigurationsApi({ name: 'ImportCfg' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ssoimportuserconfig/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('searchSsoUserImportConfigurationsApi with no limit uses default size 1000', async () => {
    await searchSsoUserImportConfigurationsApi({}, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('searchSsoUserImportConfigurationsApi with no offset defaults to 0', async () => {
    await searchSsoUserImportConfigurationsApi({}, 10)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.offset).toBe(0)
  })

  it('searchSsoUserImportConfigurationsApi returns empty items when objectList is absent', async () => {
    api.post.mockResolvedValue({ totalCount: 0 })
    const result = await searchSsoUserImportConfigurationsApi({}, 10, 0)
    expect(result.items).toEqual([])
  })

  it('searchSsoUserImportConfigurationsApi returns mapped items from objectList', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
    const result = await searchSsoUserImportConfigurationsApi({}, 10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('getSsoUserImportHistoryApi with no limit uses default size 1000', async () => {
    await getSsoUserImportHistoryApi(5, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('getSsoUserImportHistoryApi returns mapped history items', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 10 }], totalCount: 1 })
    const result = await getSsoUserImportHistoryApi(5, 10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })
})
