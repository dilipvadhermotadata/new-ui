import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getSupportPortalConfigApi: vi.fn().mockResolvedValue({}),
}))

import { useSupportPortalConfigComputed, useSupportPortalConfigMethods } from '../helpers.js'
import { useSupportPortalConfigStore } from '../supportPortalConfigStore.js'

describe('Support Portal Config Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useSupportPortalConfigComputed', () => {
    it('allowRegistration ref is reactive to store changes', () => {
      const store = useSupportPortalConfigStore()
      const { allowRegistration } = useSupportPortalConfigComputed()
      expect(allowRegistration.value).toBeUndefined()
      store.$patch({ config: { allowSelfRegistration: true } })
      expect(allowRegistration.value).toBe(true)
    })

    it('allowGuestToCreateIncident ref is reactive', () => {
      const store = useSupportPortalConfigStore()
      const { allowGuestToCreateIncident } = useSupportPortalConfigComputed()
      expect(allowGuestToCreateIncident.value).toBeUndefined()
      store.$patch({ config: { allowGuestToReportRequest: true } })
      expect(allowGuestToCreateIncident.value).toBe(true)
    })

    it('showRelatedKnowledge ref is reactive', () => {
      const store = useSupportPortalConfigStore()
      const { showRelatedKnowledge } = useSupportPortalConfigComputed()
      store.$patch({ config: { showRelatedKnowledge: true } })
      expect(showRelatedKnowledge.value).toBe(true)
    })

    it('allowToLinkAsset ref is reactive', () => {
      const store = useSupportPortalConfigStore()
      const { allowToLinkAsset } = useSupportPortalConfigComputed()
      store.$patch({ config: { allowToLinkAsset: false } })
      expect(allowToLinkAsset.value).toBe(false)
    })

    it('selfServiceSetting ref is reactive', () => {
      const store = useSupportPortalConfigStore()
      const { selfServiceSetting } = useSupportPortalConfigComputed()
      store.$patch({ config: { selfServiceSetting: 'restricted' } })
      expect(selfServiceSetting.value).toBe('restricted')
    })

    it('allowRequesterToAccestTicketSignatureTab ref is reactive', () => {
      const store = useSupportPortalConfigStore()
      const { allowRequesterToAccestTicketSignatureTab } = useSupportPortalConfigComputed()
      expect(allowRequesterToAccestTicketSignatureTab.value).toBeUndefined()
      store.$patch({ config: { allowRequesterToAccestTicketSignatureTab: true } })
      expect(allowRequesterToAccestTicketSignatureTab.value).toBe(true)
    })

    it('exposes all expected properties', () => {
      const computed = useSupportPortalConfigComputed()
      expect(computed).toHaveProperty('allowRequesterToAccestTicketSignatureTab')
      expect(computed).toHaveProperty('allowRegistration')
      expect(computed).toHaveProperty('allowGuestToCreateIncident')
      expect(computed).toHaveProperty('allowGuestToRequestForService')
      expect(computed).toHaveProperty('showRelatedKnowledge')
      expect(computed).toHaveProperty('allowToLinkAsset')
      expect(computed).toHaveProperty('autoLinkRequesterAsset')
      expect(computed).toHaveProperty('autoLinkRequesterCi')
      expect(computed).toHaveProperty('allowToLinkOthersAsset')
      expect(computed).toHaveProperty('allowToLinkCi')
      expect(computed).toHaveProperty('allowToReopenClosedReq')
      expect(computed).toHaveProperty('allowToCloseReq')
      expect(computed).toHaveProperty('closedGraceTimeType')
      expect(computed).toHaveProperty('closedGraceTime')
      expect(computed).toHaveProperty('allowToReopenResolvedReq')
      expect(computed).toHaveProperty('resolvedGraceTimeType')
      expect(computed).toHaveProperty('resolvedGraceTime')
      expect(computed).toHaveProperty('allowRequesterToAccessKB')
      expect(computed).toHaveProperty('allowRequesterToSubmitFeedback')
      expect(computed).toHaveProperty('selfServiceSetting')
      expect(computed).toHaveProperty('mandateCommentToReopenRequest')
      expect(computed).toHaveProperty('allowRequestDueBy')
      expect(computed).toHaveProperty('requestAccessScopes')
    })
  })

  describe('useSupportPortalConfigMethods', () => {
    it('exposes fetchConfigs function', () => {
      const methods = useSupportPortalConfigMethods()
      expect(typeof methods.fetchConfigs).toBe('function')
    })

    it('exposes initSupportPortalConfig function', () => {
      const methods = useSupportPortalConfigMethods()
      expect(typeof methods.initSupportPortalConfig).toBe('function')
    })

    it('exposes destroySupportPortalConfig function', () => {
      const methods = useSupportPortalConfigMethods()
      expect(typeof methods.destroySupportPortalConfig).toBe('function')
    })

    it('destroySupportPortalConfig resets the store', () => {
      const store = useSupportPortalConfigStore()
      store.$patch({ config: { allowSelfRegistration: true } })
      const { destroySupportPortalConfig } = useSupportPortalConfigMethods()
      destroySupportPortalConfig()
      expect(store.config).toEqual({})
    })

    it('fetchConfigs calls getSupportPortalConfigApi', async () => {
      const { getSupportPortalConfigApi } = await import('../api.js')
      getSupportPortalConfigApi.mockResolvedValueOnce({ allowSelfRegistration: true })
      const { fetchConfigs } = useSupportPortalConfigMethods()
      await fetchConfigs()
      expect(getSupportPortalConfigApi).toHaveBeenCalled()
    })

    it('fetchConfigs updates the store', async () => {
      const { getSupportPortalConfigApi } = await import('../api.js')
      getSupportPortalConfigApi.mockResolvedValueOnce({ allowSelfRegistration: true })
      const store = useSupportPortalConfigStore()
      const { fetchConfigs } = useSupportPortalConfigMethods()
      await fetchConfigs()
      expect(store.config).toEqual({ allowSelfRegistration: true })
    })
  })
})
