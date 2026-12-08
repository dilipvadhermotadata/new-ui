import { defineStore } from 'pinia'
import { searchProvidersApi } from '@/modules/digital-signature/digital-signature-api'
import { isLoggedIn } from '@utils/auth'

export const useDigitalSignatureStore = defineStore('digitalSignature', {
  state: () => ({
    providers: [],
  }),
  getters: {
    providerMap(state) {
      const map = {}
      state.providers.forEach((p) => {
        map[p.id] = p
      })
      return map
    },
    providerOptions(state) {
      return state.providers.map((p) => ({
        key: p.id,
        id: p.id,
        value: p.id,
        text: p.name,
        label: p.name,
        provider: p.provider,
      }))
    },
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetchProviders()
      }
    },
    async fetchProviders() {
      const data = await searchProvidersApi(null, 1000, 0)
      this.providers = Object.freeze(data.items || [])
      return this.providers
    },
    getProviderName(id) {
      const provider = this.providerMap[id]
      return provider ? provider.name : ''
    },
    destroy() {
      this.providers = []
    },
  },
})
