import { defineStore } from 'pinia'
import { buildImageUrlFromRefFileName } from '@data/attachment'
import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'
import { getBrandingApi, updateBrandingApi } from './api'

export const useBrandingStore = defineStore('branding', {
  state: () => ({
    branding: getSavedState('branding') || {},
  }),
  getters: {
    logo: (state) => state.branding.logoSrc,
    darkThemeLogo: (state) => state.branding.darkThemeLogoSrc,
    favicon: (state) => state.branding.faviconSrc,
    companyFavicon: (state) => state.branding.faviconSrc,
    linkbackUrl: (state) => state.branding.linkbackUrl,
    technicianPortalLogoAlignment: (state) =>
      state.branding.technicianPortalLogoAlignment || 'left',
    supportPortalLogoAlignment: (state) => state.branding.supportPortalLogoAlignment || 'left',
    guestUserLandingPage: (state) => state.branding.guestUserLandingPage,
    supportPortalBackground: (state) => {
      if (
        ((state.branding || {}).supportPortalBackground || {}) &&
        (((state.branding || {}).supportPortalBackground || {})[0] || {}).refFileName
      ) {
        return buildImageUrlFromRefFileName(
          (((state.branding || {}).supportPortalBackground || {})[0] || {}).refFileName
        )
      }
    },
    productSetupGuideBackground: (state) => {
      if (
        ((state.branding || {}).productSetupGuideBackground || {}) &&
        (((state.branding || {}).productSetupGuideBackground || {})[0] || {}).refFileName
      ) {
        return buildImageUrlFromRefFileName(
          (((state.branding || {}).productSetupGuideBackground || {})[0] || {}).refFileName
        )
      }
    },
  },
  actions: {
    async init() {
      await this.fetch()
    },
    async fetch(opts = {}) {
      const { force, ...params } = opts
      if (Object.keys(this.branding).length && !force) return
      const data = await getBrandingApi(params)
      this.branding = data
      saveState('branding', data)
      return data
    },
    async updateBranding(payload) {
      const data = await updateBrandingApi(payload)
      this.branding = data
      saveState('branding', data)
      return data
    },
    destroy() {
      // Clear branding state and localStorage when user is logged out
      this.branding = {}
      saveState('branding', {})
    },
  },
})

function getSavedState(key) {
  if (window.localStorage.getItem(key)) {
    try {
      return JSON.parse(getDecryptedPassword(window.localStorage.getItem(key)))
    } catch (error) {
      return null
    }
  }
  return ''
}

function saveState(key, state) {
  window.localStorage.setItem(key, getEncryptedPassword(JSON.stringify(state)))
}
