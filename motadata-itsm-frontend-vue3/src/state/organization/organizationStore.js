import { defineStore } from 'pinia'
import { isLoggedIn } from '@utils/auth'
import { LANGUAGE_MAP } from '@utils/language-map'
import { getOrganizationApi, updateOrganizationApi } from './api'

export const useOrganizationStore = defineStore('organization', {
  state: () => ({
    organization: {},
  }),
  getters: {
    defaultTimeZone: (state) => state.organization.timezone,
    multiTenantEnabled: (state) => state.organization.multiTenantEnabled,
    multiTenantEnvironment: (state) => state.organization.multiTenantEnvironment,
    organizationIsRtl: (state) => {
      if (state.organization) {
        const lang = LANGUAGE_MAP[state.organization.defaultLanguage]
        return ['ar'].indexOf(lang) >= 0
      }
      return false
    },
    enabledCurrency: (state) => state.organization.currencyIds,
    productSetupDone: (state) => state.organization.productSetupDone,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(params) {
      const data = await getOrganizationApi(params)
      this.organization = data
      return data
    },
    async updateOrganization(payload) {
      const data = await updateOrganizationApi(payload)
      this.organization = data
      return data
    },
    destroy() {
      this.organization = {}
    },
  },
})
