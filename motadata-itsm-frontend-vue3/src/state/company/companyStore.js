import { defineStore } from 'pinia'
import { isLoggedIn } from '@utils/auth'
import { getCompaniesApi } from './api'

export const useCompanyStore = defineStore('company', {
  state: () => ({
    companiesOptions: [],
    isCompaniesLoaded: false,
  }),
  getters: {
    companyOptions: (state) =>
      state.companiesOptions.map((item) => ({
        ...item,
        key: item.id,
        text: item.displayName,
      })),
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch() {
      const data = await getCompaniesApi()
      this.companiesOptions = Object.freeze(data.items)
      this.isCompaniesLoaded = true
    },
    destroy() {
      this.companiesOptions = []
      this.isCompaniesLoaded = false
    },
  },
})
