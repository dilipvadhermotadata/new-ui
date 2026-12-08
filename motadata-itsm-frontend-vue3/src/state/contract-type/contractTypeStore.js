import { defineStore } from 'pinia'
import { getContractTypeApi } from './api'

export const useContractTypeStore = defineStore('contractType', {
  state: () => ({
    contractTypes: [],
  }),
  getters: {
    contractTypeOptions: (state) => state.contractTypes,
  },
  actions: {
    async init() {},
    async fetch() {
      const data = await getContractTypeApi(true)
      this.contractTypes = Object.freeze(data)
    },
    destroy() {
      this.contractTypes = []
    },
  },
})
