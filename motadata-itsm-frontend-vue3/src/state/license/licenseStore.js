import { defineStore } from 'pinia'
import Moment from 'moment'
import { getLicenseInformationApi } from './api'
import constants from '@/constants'

export const useLicenseStore = defineStore('license', {
  state: () => ({
    license: {},
  }),
  getters: {
    isTrial: (state) => state.license.trial,
    isSuspended: (state) => state.license.status !== 'active',
    isLicenseExpiring: (state) => {
      if (state.license.trial) {
        return false
      }
      const expiresAt = Moment.unix(state.license.expiresAt / 1000)
      const now = Moment().utc()
      const diffInDays = expiresAt.diff(now, 'days')
      return diffInDays <= 15 && diffInDays >= 0
    },
    isTrialExpired: (state) => {
      if (state.license.trial) {
        const expiresAt = Moment.unix(state.license.expiresAt / 1000)
        const now = Moment().utc()
        return now.isSameOrAfter(expiresAt)
      }
      return false
    },
    isLicenseExpired: (state) => {
      if (state.license.trial) {
        return false
      }
      const expiresAt = Moment.unix(state.license.expiresAt / 1000)
      const now = Moment().utc()
      return now.isSameOrAfter(expiresAt)
    },
    trialExpiresAt: (state) => state.license.expiresAt,
    availableModules: (state) => state.license.availableModules || [],
    mspEnabled: (state) => state.license.mspEnabled,
    mspPortal: (state) => state.license.mspPortal,
    isSaasApplication: (state) => state.license.environmentType === 'aws-saas',
    aiEnabled: (state) => state.license.aiEnabled,
    hasProjectRequesterLicense: (state) =>
      (state.license.availableModules || []).includes(constants.PROJECT) &&
      state.license.projectRequesterCount > 0,
    userLicenseType: (state) => state.license.userLicenseType,
  },
  actions: {
    async init() {
      await this.fetch()
    },
    async fetch() {
      const data = await getLicenseInformationApi()
      this.license = data
      return data
    },
    updateLicense(payload) {
      this.license = payload
    },
    destroy() {
      this.license = {}
    },
  },
})
