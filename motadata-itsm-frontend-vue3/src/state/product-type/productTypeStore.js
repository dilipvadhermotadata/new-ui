import { defineStore } from 'pinia'
import { getProductTypeApi } from './api'

// Every picker row mounts before the first response lands; they all share this request.
let pendingFetch = null

export const useProductTypeStore = defineStore('productType', {
  state: () => ({
    productType: [],
    isTypesLoaded: false,
  }),
  getters: {
    productTypeOptions: (state) => state.productType,
    isProductTypeLoaded: (state) => state.isTypesLoaded,
  },
  actions: {
    async init() {},
    fetch() {
      pendingFetch ??= getProductTypeApi(true)
        .then((data) => {
          this.productType = Object.freeze(data)
          this.isTypesLoaded = true
        })
        .finally(() => {
          pendingFetch = null
        })
      return pendingFetch
    },
    destroy() {
      this.productType = []
      this.isTypesLoaded = false
    },
  },
})
