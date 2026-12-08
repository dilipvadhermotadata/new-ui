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

vi.mock('@/data/support-portal', () => ({
  transformSupportPortalForList: (d) => d,
  transformSupportPortalForServer: (d) => d,
}))

vi.mock('@/data/attachment', () => ({
  transformAttachment: (d) => d,
  buildImageUrlFromRefFileName: (name) => `/img/${name}`,
}))

import api from '@/api'
import { getEncryptedPassword } from '@/utils/password'
import {
  getSupportPortalsApi,
  createSupportPortalApi,
  updateSupportPortalApi,
  deleteSupportPortalApi,
  getBrandingByIdApi,
  updateBrandingByIdApi,
  getSupportPortalSettingsByIdApi,
  updateSupportPortalSettingsByIdApi,
} from '../support-portal-crud-api.js'

describe('support-portal-crud-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    api.get.mockResolvedValue({})
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  it('getSupportPortalsApi calls POST /supportportal/search/byqual', async () => {
    await getSupportPortalsApi(10, 0)
    expect(api.post).toHaveBeenCalledWith('/supportportal/search/byqual', {}, expect.any(Object))
  })

  it('createSupportPortalApi calls POST /supportportal', async () => {
    await createSupportPortalApi({ name: 'Portal1' })
    expect(api.post).toHaveBeenCalledWith('/supportportal', expect.any(Object), expect.any(Object))
  })

  it('updateSupportPortalApi calls PATCH /supportportal/{id}', async () => {
    await updateSupportPortalApi({ id: 3, name: 'Updated' })
    expect(api.patch).toHaveBeenCalledWith(
      '/supportportal/3',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('deleteSupportPortalApi calls DELETE /supportportal/{id}', async () => {
    await deleteSupportPortalApi(3)
    expect(api.delete).toHaveBeenCalledWith('/supportportal/3', expect.any(Object))
  })

  it('getBrandingByIdApi calls GET /branding/{id}', async () => {
    await getBrandingByIdApi(7)
    expect(api.get).toHaveBeenCalledWith('/branding/7')
  })

  it('updateBrandingByIdApi calls PATCH /branding/{brandingId}', async () => {
    await updateBrandingByIdApi({ name: 'Brand' }, 7)
    expect(api.patch).toHaveBeenCalledWith('/branding/7', expect.any(Object), expect.any(Object))
  })

  it('round-trips supportPortalLogoAlignment', async () => {
    api.get.mockResolvedValueOnce({ id: 7, supportPortalLogoAlignment: 'center' })
    expect((await getBrandingByIdApi(7)).supportPortalLogoAlignment).toBe('center')

    await updateBrandingByIdApi({ id: 7, supportPortalLogoAlignment: 'right' }, 7)
    expect(api.patch.mock.calls[0][1].supportPortalLogoAlignment).toBe('right')
  })

  it('defaults supportPortalLogoAlignment to left', async () => {
    expect((await getBrandingByIdApi(7)).supportPortalLogoAlignment).toBe('left')

    await updateBrandingByIdApi({ id: 7 }, 7)
    expect(api.patch.mock.calls[0][1].supportPortalLogoAlignment).toBe('left')
  })

  it('getSupportPortalSettingsByIdApi calls GET /supportPortalConfig/{id}', async () => {
    await getSupportPortalSettingsByIdApi(9)
    expect(api.get).toHaveBeenCalledWith('/supportPortalConfig/9')
  })

  it('updateSupportPortalSettingsByIdApi calls PATCH /supportPortalConfig/{id}', async () => {
    await updateSupportPortalSettingsByIdApi({ allowGuestToReportRequest: true }, 9)
    expect(api.patch).toHaveBeenCalledWith(
      '/supportPortalConfig/9',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('getSupportPortalSettingsByIdApi maps showSignatureTab → allowRequesterToAccestTicketSignatureTab', async () => {
    api.get.mockResolvedValueOnce({ showSignatureTab: true })
    const result = await getSupportPortalSettingsByIdApi(9)
    expect(result.allowRequesterToAccestTicketSignatureTab).toBe(true)
  })

  it('updateSupportPortalSettingsByIdApi maps allowRequesterToAccestTicketSignatureTab → showSignatureTab', async () => {
    await updateSupportPortalSettingsByIdApi({ allowRequesterToAccestTicketSignatureTab: true }, 9)
    expect(api.patch).toHaveBeenCalledWith(
      '/supportPortalConfig/9',
      expect.objectContaining({ showSignatureTab: true }),
      expect.any(Object)
    )
  })

  // Bug 45431: /supportPortalConfig/{id} returns EncryptedRest. Without the decrypt step the
  // transform reads the envelope and every setting comes back undefined (MSP copy silently blank).
  const encryptedRest = (obj) => ({ data: getEncryptedPassword(JSON.stringify(obj)) })

  it('getSupportPortalSettingsByIdApi decrypts an EncryptedRest response', async () => {
    api.get.mockResolvedValueOnce(
      encryptedRest({ showSignatureTab: true, allowGuestToReportRequest: true })
    )
    const result = await getSupportPortalSettingsByIdApi(9)
    expect(result.allowRequesterToAccestTicketSignatureTab).toBe(true)
    expect(result.allowGuestToReportRequest).toBe(true)
  })

  it('updateSupportPortalSettingsByIdApi decrypts an EncryptedRest response', async () => {
    api.patch.mockResolvedValueOnce(encryptedRest({ showSignatureTab: true }))
    const result = await updateSupportPortalSettingsByIdApi({}, 9)
    expect(result.allowRequesterToAccestTicketSignatureTab).toBe(true)
  })

  it('getSupportPortalSettingsByIdApi still handles a plain (unencrypted) response', async () => {
    api.get.mockResolvedValueOnce({ allowGuestToReportRequest: true })
    const result = await getSupportPortalSettingsByIdApi(9)
    expect(result.allowGuestToReportRequest).toBe(true)
  })
})
