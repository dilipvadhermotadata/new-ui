import { defineStore } from 'pinia'
import { getDeploymentPoliciesApi } from '@/modules/patch-management/api/deployment-policy-api'

export const useDeploymentPolicyStore = defineStore('deploymentPolicy', {
  state: () => ({
    policies: [],
    loaded: false,
    loading: false,
  }),
  getters: {
    options(state) {
      return (state.policies || []).map((d) => ({
        key: d.id,
        text: d.name,
        value: d.id,
      }))
    },
    isLoaded(state) {
      return state.loaded
    },
  },
  actions: {
    async fetch(force = false) {
      if (this.loading) return
      if (this.loaded && !force) return
      this.loading = true
      try {
        const { items } = await getDeploymentPoliciesApi({})
        this.policies = items || []
        this.loaded = true
      } finally {
        this.loading = false
      }
    },
    destroy() {
      this.policies = []
      this.loaded = false
    },
  },
})
