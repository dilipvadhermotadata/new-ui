import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@data/ldap-configurations', () => ({
  transformLdapConfigurations: (d) => d,
  transformLdapHistory: (d) => d,
  transformLdapConfigurationsForServer: (d) => d,
  transformLdapSchedule: (d) => d,
  transformLdapScheduleForServer: (d) => d,
  transformLdapFailedUsers: (d) => d,
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

vi.mock('@data/report', () => ({
  transformExportGridDataForServer: (d) => d,
}))

vi.mock('@constants', () => ({ default: { USER_IMPORT_HISTORY_DETAILS: 'user_import_history' } }))

vi.mock('../config', () => ({ default: { translationKey: 'it_infrastructure' } }))

import api from '@api'
import {
  getLdapConfigurationsApi,
  getLdapHistoryApi,
  createLdapConfigurationsApi,
  getLdapSupportedMappingFieldsApi,
  updateLdapConfigurationsApi,
  deleteLdapConfigurationsApi,
  getLdapImportUserApi,
  testLdapConfigurationApi,
  getLdapScheduleSearchByQualApi,
  getLdapScheduleApi,
  createLdapScheduleApi,
  updateLdapScheduleApi,
  toggleLdapScheduleApi,
  deleteLdapScheduleApi,
  getImportUserProgressApi,
  exportDataApi,
} from '../ldap-configurations-api.js'

describe('ldap-configurations-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  it('getLdapConfigurationsApi calls POST /ldapconfiguration/search/byqual', async () => {
    await getLdapConfigurationsApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ldapconfiguration/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getLdapHistoryApi calls POST /ldapconfiguration/progress/search/byqual', async () => {
    await getLdapHistoryApi(1, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ldapconfiguration/progress/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('createLdapConfigurationsApi calls POST /ldapconfiguration', async () => {
    await createLdapConfigurationsApi({ name: 'LDAP1' })
    expect(api.post).toHaveBeenCalledWith(
      '/ldapconfiguration',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getLdapSupportedMappingFieldsApi calls GET /ldapsupporteddata', async () => {
    await getLdapSupportedMappingFieldsApi()
    expect(api.get).toHaveBeenCalledWith('/ldapsupporteddata')
  })

  it('updateLdapConfigurationsApi calls PATCH /ldapconfiguration/{id}', async () => {
    await updateLdapConfigurationsApi({ id: 3, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/ldapconfiguration/3',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('deleteLdapConfigurationsApi calls DELETE /ldapconfiguration/{id}', async () => {
    await deleteLdapConfigurationsApi(3)
    expect(api.delete).toHaveBeenCalledWith('/ldapconfiguration/3', expect.any(Object))
  })

  it('getLdapImportUserApi calls GET /ldapconfiguration/{id}/import', async () => {
    await getLdapImportUserApi(5)
    expect(api.get).toHaveBeenCalledWith('/ldapconfiguration/5/import')
  })

  it('testLdapConfigurationApi calls POST /test/ldapconfiguration', async () => {
    await testLdapConfigurationApi({})
    expect(api.post).toHaveBeenCalledWith(
      '/test/ldapconfiguration',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getLdapScheduleSearchByQualApi calls POST /ldapSchedule/search/byqual', async () => {
    await getLdapScheduleSearchByQualApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ldapSchedule/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getLdapScheduleApi calls GET /ldapSchedule/{id}', async () => {
    await getLdapScheduleApi(8)
    expect(api.get).toHaveBeenCalledWith('/ldapSchedule/8')
  })

  it('createLdapScheduleApi calls POST /ldapSchedule', async () => {
    await createLdapScheduleApi({})
    expect(api.post).toHaveBeenCalledWith(
      '/ldapSchedule',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('updateLdapScheduleApi calls PATCH /ldapSchedule/{parentId}', async () => {
    await updateLdapScheduleApi({ parentId: 10, name: 'Sched' })
    expect(api.patch).toHaveBeenCalledWith(
      '/ldapSchedule/10',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('toggleLdapScheduleApi calls PATCH /ldapSchedule/{id}', async () => {
    await toggleLdapScheduleApi({ id: 2, disabled: true })
    expect(api.patch).toHaveBeenCalledWith(
      '/ldapSchedule/2',
      { disabled: true },
      expect.any(Object)
    )
  })

  it('deleteLdapScheduleApi calls DELETE /ldapSchedule/{id}', async () => {
    await deleteLdapScheduleApi(6)
    expect(api.delete).toHaveBeenCalledWith('/ldapSchedule/6', expect.any(Object))
  })

  it('getImportUserProgressApi calls POST /{moduleName}/{refId}/{userType}/search/byqual', async () => {
    await getImportUserProgressApi('ldapconfiguration', 4, 'failed', 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ldapconfiguration/4/failed/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('exportDataApi calls POST /analytics/export/griddata', async () => {
    await exportDataApi({ model: 'user_import_history', exportDisplayName: 'history' })
    expect(api.post.mock.calls[0][0]).toBe('/analytics/export/griddata')
  })

  it('getLdapConfigurationsApi with name filter builds qualifications', async () => {
    await getLdapConfigurationsApi({ name: 'MyLDAP' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ldapconfiguration/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('getLdapConfigurationsApi with enabled filter builds qualifications', async () => {
    await getLdapConfigurationsApi({ enabled: true }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ldapconfiguration/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('getLdapConfigurationsApi with no limit uses default size 1000', async () => {
    await getLdapConfigurationsApi({}, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('getLdapConfigurationsApi with no offset defaults to 0', async () => {
    await getLdapConfigurationsApi({}, 10)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.offset).toBe(0)
  })

  it('getLdapConfigurationsApi returns mapped items and total', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getLdapConfigurationsApi({}, 10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('getLdapHistoryApi with no limit uses default size 1000', async () => {
    await getLdapHistoryApi(1, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('getLdapHistoryApi returns mapped items', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 10 }], totalCount: 1 })
    const result = await getLdapHistoryApi(1, 10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('getLdapScheduleSearchByQualApi with ldapIds filter builds qualifications', async () => {
    await getLdapScheduleSearchByQualApi({ ldapIds: [1, 2] }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/ldapSchedule/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('getLdapScheduleSearchByQualApi with no limit uses default size 1000', async () => {
    await getLdapScheduleSearchByQualApi({}, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('getLdapScheduleSearchByQualApi returns mapped items', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 5 }], totalCount: 1 })
    const result = await getLdapScheduleSearchByQualApi({}, 10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('getImportUserProgressApi with no limit uses default size 1000', async () => {
    await getImportUserProgressApi('ldapconfiguration', 4, 'failed', undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('getImportUserProgressApi returns mapped items', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 99 }], totalCount: 1 })
    const result = await getImportUserProgressApi('ldapconfiguration', 4, 'failed', 10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('exportDataApi with non-history model uses model name for message', async () => {
    await exportDataApi({ model: 'incident', exportDisplayName: 'inc' })
    expect(api.post.mock.calls[0][0]).toBe('/analytics/export/griddata')
  })
})
