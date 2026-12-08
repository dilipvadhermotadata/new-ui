import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))
vi.mock('@utils/auth', () => ({ isLoggedIn: vi.fn(() => true), isPortalLogin: vi.fn(() => false) }))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gen-id') }))
vi.mock('@utils/get-module-translator', () => ({ getRootTranslator: () => (k) => k }))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((f, op, val) => ({ f, op, val })),
  buildFlatQualificationStructure: vi.fn((q) => ({ quals: q })),
}))
vi.mock('@data/privacy-setting', () => ({
  transformUserConsent: vi.fn((d) => ({ ...d, _t: 'consent' })),
  transformUserConsentForServer: vi.fn((d) => ({ ...d, _s: true })),
}))

import api from '@api'
import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { getUserConsentApi, updateUserConsentApi, getPiiFieldsApi } from '../privacy-setting-api'

describe('privacy-setting-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getUserConsentApi', () => {
    it('gets /user/consentsetting when logged in', async () => {
      api.get.mockResolvedValueOnce({ enabled: true })
      const result = await getUserConsentApi()
      expect(api.get).toHaveBeenCalledWith('/user/consentsetting')
      expect(result).toHaveProperty('_t', 'consent')
    })

    it('gets /cportal/user/consentsetting when logged in to the support portal', async () => {
      isPortalLogin.mockReturnValueOnce(true)
      api.get.mockResolvedValueOnce({})
      await getUserConsentApi()
      expect(api.get).toHaveBeenCalledWith('/cportal/user/consentsetting')
    })

    it('gets /public/user/consentsetting when not logged in', async () => {
      isLoggedIn.mockReturnValueOnce(false)
      api.get.mockResolvedValueOnce({})
      await getUserConsentApi()
      expect(api.get).toHaveBeenCalledWith('/public/user/consentsetting')
    })
  })

  describe('updateUserConsentApi', () => {
    it('patches /user/consentsetting and transforms', async () => {
      api.patch.mockResolvedValueOnce({ enabled: false })
      const result = await updateUserConsentApi({ enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/user/consentsetting',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('_t', 'consent')
    })
  })

  describe('getPiiFieldsApi', () => {
    it('posts to field/piifields/search/byqual without filter', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getPiiFieldsApi({})
      expect(api.post).toHaveBeenCalledWith(
        'field/piifields/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('applies name filter as qualification', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ fieldName: 'email', model: 'user' }],
        totalCount: 1,
      })
      const result = await getPiiFieldsApi({ name: 'email' })
      expect(result.items[0]).toEqual({ id: 'gen-id', name: 'email', moduleName: 'user' })
      expect(result.total).toBe(1)
    })
  })
})
