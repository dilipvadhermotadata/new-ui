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

vi.mock('@/data/custom-sso-user-sync', () => ({
  transformCustomSsoUserSync: (d) => d,
  transformCustomSsoUserSyncForServer: (d) => d,
  transformCusotmSsoUserSyncHistory: (d) => d,
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

vi.mock('../config', () => ({ default: { translationKey: 'it_infrastructure' } }))

import api from '@/api'
import {
  searchCustomSsoUserSyncApi,
  createCustomSsoUserSyncApi,
  getCustomSsoUserSyncApi,
  updateCustomSsoUserSyncApi,
  getCusotmSsoUserSyncSupportedMappingFieldsApi,
  deleteCustomSsoUserSyncApi,
  getCusotmSsoUserSyncHistoryApi,
  getCustomSsoSyncUserApi,
  testCustomSsoUserSyncApi,
} from '../custom-sso-user-sync-api.js'

describe('custom-sso-user-sync-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  it('searchCustomSsoUserSyncApi calls POST /customsso/usersync/search/byqual', async () => {
    await searchCustomSsoUserSyncApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/customsso/usersync/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('createCustomSsoUserSyncApi calls POST /customsso/usersync', async () => {
    await createCustomSsoUserSyncApi({ name: 'Sync1' })
    expect(api.post).toHaveBeenCalledWith(
      '/customsso/usersync',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getCustomSsoUserSyncApi calls GET /customsso/usersync/{id}', async () => {
    await getCustomSsoUserSyncApi({ id: 7 })
    expect(api.get).toHaveBeenCalledWith('/customsso/usersync/7')
  })

  it('updateCustomSsoUserSyncApi calls PATCH /customsso/usersync/{id}', async () => {
    await updateCustomSsoUserSyncApi({ id: 7, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/customsso/usersync/7',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getCusotmSsoUserSyncSupportedMappingFieldsApi calls GET /customsso/usersync/{provider}/supporteddata', async () => {
    await getCusotmSsoUserSyncSupportedMappingFieldsApi('okta')
    expect(api.get).toHaveBeenCalledWith('/customsso/usersync/okta/supporteddata')
  })

  it('deleteCustomSsoUserSyncApi calls DELETE /customsso/usersync/{id}', async () => {
    await deleteCustomSsoUserSyncApi(55)
    expect(api.delete).toHaveBeenCalledWith('/customsso/usersync/55', expect.any(Object))
  })

  it('getCusotmSsoUserSyncHistoryApi calls POST /userimport/{refId}/progress/search/byqual', async () => {
    await getCusotmSsoUserSyncHistoryApi(3, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/userimport/3/progress/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getCustomSsoSyncUserApi calls GET /customsso/usersync/{id}/importuser', async () => {
    await getCustomSsoSyncUserApi(11)
    expect(api.get).toHaveBeenCalledWith('/customsso/usersync/11/importuser')
  })

  it('testCustomSsoUserSyncApi calls POST /customsso/usersync/{provider}/testconnection', async () => {
    await testCustomSsoUserSyncApi('azure', {})
    expect(api.post).toHaveBeenCalledWith(
      '/customsso/usersync/azure/testconnection',
      expect.any(Object),
      expect.any(Object)
    )
  })
})
