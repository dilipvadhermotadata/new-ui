import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mockGetSupportPortalConfigApi = vi.fn().mockResolvedValue({})

vi.mock('../api.js', () => ({
  getSupportPortalConfigApi: (...args) => mockGetSupportPortalConfigApi(...args),
}))

import { useSupportPortalConfigStore } from '../supportPortalConfigStore.js'

describe('useSupportPortalConfigStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSupportPortalConfigApi.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useSupportPortalConfigStore()
  })

  describe('initial state', () => {
    it('has config as empty object', () => {
      expect(store.config).toEqual({})
    })
  })

  describe('getters', () => {
    it('allowRegistration returns undefined when not set', () => {
      expect(store.allowRegistration).toBeUndefined()
    })

    it('allowRegistration returns config.allowSelfRegistration', () => {
      store.$patch({ config: { allowSelfRegistration: true } })
      expect(store.allowRegistration).toBe(true)
    })

    it('allowGuestToCreateIncident returns config.allowGuestToReportRequest', () => {
      store.$patch({ config: { allowGuestToReportRequest: true } })
      expect(store.allowGuestToCreateIncident).toBe(true)
    })

    it('allowGuestToRequestForService returns config.allowGuestRequestersToRequestForService', () => {
      store.$patch({ config: { allowGuestRequestersToRequestForService: false } })
      expect(store.allowGuestToRequestForService).toBe(false)
    })

    it('showRelatedKnowledge returns config value', () => {
      store.$patch({ config: { showRelatedKnowledge: true } })
      expect(store.showRelatedKnowledge).toBe(true)
    })

    it('allowToLinkAsset returns config value', () => {
      store.$patch({ config: { allowToLinkAsset: false } })
      expect(store.allowToLinkAsset).toBe(false)
    })

    it('autoLinkRequesterAsset returns config value', () => {
      store.$patch({ config: { autoLinkRequesterAsset: true } })
      expect(store.autoLinkRequesterAsset).toBe(true)
    })

    it('allowToReopenClosedReq returns config value', () => {
      store.$patch({ config: { allowToReopenClosedReq: true } })
      expect(store.allowToReopenClosedReq).toBe(true)
    })

    it('closedGraceTimeType returns config value', () => {
      store.$patch({ config: { closedGraceTimeType: 'days' } })
      expect(store.closedGraceTimeType).toBe('days')
    })

    it('allowRequesterToAccessKB returns config value', () => {
      store.$patch({ config: { allowRequesterToAccessKB: true } })
      expect(store.allowRequesterToAccessKB).toBe(true)
    })

    it('allowRequesterToSubmitFeedback returns config value', () => {
      store.$patch({ config: { allowRequesterToSubmitFeedback: false } })
      expect(store.allowRequesterToSubmitFeedback).toBe(false)
    })

    it('selfServiceSetting returns config value', () => {
      store.$patch({ config: { selfServiceSetting: 'all' } })
      expect(store.selfServiceSetting).toBe('all')
    })

    it('allowRequesterToAccestTicketSignatureTab returns undefined when not set', () => {
      expect(store.allowRequesterToAccestTicketSignatureTab).toBeUndefined()
    })

    it('allowRequesterToAccestTicketSignatureTab returns config value', () => {
      store.$patch({ config: { allowRequesterToAccestTicketSignatureTab: true } })
      expect(store.allowRequesterToAccestTicketSignatureTab).toBe(true)
    })

    it('requestAccessScopes returns config value', () => {
      store.$patch({ config: { requestAccessScopes: ['own'] } })
      expect(store.requestAccessScopes).toEqual(['own'])
    })

    it('mandateCommentToReopenRequest returns config value', () => {
      store.$patch({ config: { mandateCommentToReopenRequest: true } })
      expect(store.mandateCommentToReopenRequest).toBe(true)
    })

    it('allowRequestDueBy returns config value', () => {
      store.$patch({ config: { allowRequestDueBy: true } })
      expect(store.allowRequestDueBy).toBe(true)
    })
  })

  describe('init action', () => {
    it('calls fetch on init', async () => {
      mockGetSupportPortalConfigApi.mockResolvedValueOnce({ allowSelfRegistration: true })
      await store.init()
      expect(mockGetSupportPortalConfigApi).toHaveBeenCalled()
    })
  })

  describe('fetch action', () => {
    it('calls getSupportPortalConfigApi and updates config', async () => {
      const mockData = {
        allowSelfRegistration: true,
        allowGuestToReportRequest: false,
      }
      mockGetSupportPortalConfigApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(mockGetSupportPortalConfigApi).toHaveBeenCalled()
      expect(store.config).toEqual(mockData)
    })

    it('returns the fetched data', async () => {
      const mockData = { allowSelfRegistration: false }
      mockGetSupportPortalConfigApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('freezes the stored config', async () => {
      const mockData = { allowSelfRegistration: true }
      mockGetSupportPortalConfigApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(Object.isFrozen(store.config)).toBe(true)
    })

    it('passes params to getSupportPortalConfigApi', async () => {
      mockGetSupportPortalConfigApi.mockResolvedValueOnce({})
      await store.fetch({ mspId: 3 })
      expect(mockGetSupportPortalConfigApi).toHaveBeenCalledWith({ mspId: 3 })
    })
  })

  describe('destroy action', () => {
    it('resets config to empty object', () => {
      store.$patch({ config: { allowSelfRegistration: true } })
      store.destroy()
      expect(store.config).toEqual({})
    })
  })
})
