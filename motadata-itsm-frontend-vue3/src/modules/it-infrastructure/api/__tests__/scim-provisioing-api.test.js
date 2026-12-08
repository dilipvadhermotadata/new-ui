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

vi.mock('@data/scim-provisioning', () => ({
  transformScimProvisioningForServer: (d) => d,
  transformScimProvisioning: (d) => d,
  transformScimSupportData: (d) => d,
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

import api from '@api'
import {
  getScimProvisioningApi,
  createScimProvisioningApi,
  updateScimProvisioningApi,
  toggleScimProvisioing,
  deleteScimProvisioningApi,
  getScimSupporrtedDataApi,
} from '../scim-provisioing-api.js'

describe('scim-provisioing-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  it('getScimProvisioningApi calls POST /scim/config/search/byqual', async () => {
    await getScimProvisioningApi({}, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/scim/config/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('createScimProvisioningApi calls POST /scim/config', async () => {
    await createScimProvisioningApi({ name: 'SCIM1' })
    expect(api.post).toHaveBeenCalledWith(
      '/scim/config',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('updateScimProvisioningApi calls PATCH /scim/config/{id}', async () => {
    await updateScimProvisioningApi({ id: 5, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/scim/config/5',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('toggleScimProvisioing calls PATCH /scim/config/{id} with enabled flag', async () => {
    await toggleScimProvisioing(5, true)
    expect(api.patch).toHaveBeenCalledWith(
      '/scim/config/5',
      { enabled: true },
      expect.any(Object)
    )
  })

  it('deleteScimProvisioningApi calls DELETE /scim/config/{id}', async () => {
    await deleteScimProvisioningApi(5)
    expect(api.delete).toHaveBeenCalledWith('/scim/config/5', expect.any(Object))
  })

  it('getScimSupporrtedDataApi calls GET /scim/config/supporteddata', async () => {
    await getScimSupporrtedDataApi()
    expect(api.get).toHaveBeenCalledWith('/scim/config/supporteddata')
  })

  it('getScimProvisioningApi with name filter builds qualifications', async () => {
    await getScimProvisioningApi({ name: 'MyScim' }, 10, 0)
    expect(api.post).toHaveBeenCalledWith(
      '/scim/config/search/byqual',
      expect.objectContaining({ qualDetails: expect.anything() }),
      expect.any(Object)
    )
  })

  it('getScimProvisioningApi with no limit uses default size 1000', async () => {
    await getScimProvisioningApi({}, undefined, 0)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.size).toBe(1000)
  })

  it('getScimProvisioningApi with no offset defaults to 0', async () => {
    await getScimProvisioningApi({}, 10)
    const callArgs = api.post.mock.calls[0][2]
    expect(callArgs.params.offset).toBe(0)
  })

  it('getScimProvisioningApi returns mapped items and total', async () => {
    api.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
    const result = await getScimProvisioningApi({}, 10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('getScimProvisioningApi returns empty items when objectList is empty', async () => {
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    const result = await getScimProvisioningApi({}, 10, 0)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })
})
