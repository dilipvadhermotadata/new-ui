import { defineStore } from 'pinia'
import { fetchCurrencyApi, fetchAllCurrencyApi } from './api'
import { isLoggedIn } from '@utils/auth'

// Kept outside the state so it is never serialised or watched — it only exists to collapse
// the burst of identical calls a list of currency cells makes on first paint.
let inFlight = {}

function dedupe(key, request) {
  const promise = request().finally(() => {
    // Only the promise still occupying the slot may clear it. A forced call started while
    // an earlier request was in flight replaces the slot, and the one it replaced must not
    // then wipe its successor and let a third caller fire a redundant request.
    if (inFlight[key] === promise) {
      inFlight[key] = undefined
    }
  })
  inFlight[key] = promise
  return promise
}

export const useCurrencyStore = defineStore('currency', {
  state: () => ({
    currencyIds: [],
    allCurrencyIds: [],
  }),
  getters: {
    currencyIdOptions: (state) => state.currencyIds,
    allCurrencyIdOptions: (state) => state.allCurrencyIds,
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        await this.fetch()
      }
    },
    async fetch(opts = {}) {
      const { force, ...params } = opts
      if (this.currencyIds.length && !force) return
      if (inFlight.enabled && !force) return inFlight.enabled
      return dedupe('enabled', () =>
        fetchCurrencyApi(params).then((data) => {
          this.currencyIds = Object.freeze(data)
        })
      )
    },
    // The full catalogue, archived and not-yet-enabled currencies included. A currency field
    // is configured from this list, so it is the only one that can resolve every field's
    // code — the enabled list alone leaves `26` unresolvable (ACF_001 §2.4).
    async fetchAll(opts = {}) {
      const { force, ...params } = opts
      if (this.allCurrencyIds.length && !force) return
      if (inFlight.all && !force) return inFlight.all
      return dedupe('all', () =>
        fetchAllCurrencyApi(params).then((data) => {
          this.allCurrencyIds = Object.freeze(data)
        })
      )
    },
    destroy() {
      this.currencyIds = []
      this.allCurrencyIds = []
      inFlight = {}
    },
  },
})
