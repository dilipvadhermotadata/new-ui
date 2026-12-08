import { defineStore } from 'pinia'
import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'
import { getGuidedTourApi, updateGuidedTourApi } from './api'

function getSavedState(key) {
  const item = window.localStorage.getItem(key)
  if (item) {
    try {
      return JSON.parse(getDecryptedPassword(item))
    } catch (error) {
      return null
    }
  }
  return null
}

function saveState(key, state) {
  window.localStorage.setItem(key, getEncryptedPassword(JSON.stringify(state)))
}

export const useGuidedTourStore = defineStore('guidedTour', {
  state: () => ({
    guidedTour: getSavedState('guidedTour') || {},
  }),
  getters: {
    setupCompleted: (state) => state.guidedTour.setupCompleted,
    setupCompletedGuides: (state) => state.guidedTour.setupCompletedGuides,
    setupCompletedSections: (state) => state.guidedTour.setupCompletedSections,
    setupCompletedSteps: (state) => state.guidedTour.setupCompletedSteps,
  },
  actions: {
    async fetch(params) {
      const data = await getGuidedTourApi(params)
      this.guidedTour = data
      saveState('guidedTour', data)
    },
    async updateGuidedTour(payload) {
      const data = await updateGuidedTourApi(payload)
      this.guidedTour = data
      saveState('guidedTour', data)
      await this.fetch()
    },
    destroy() {
      this.guidedTour = {}
      saveState('guidedTour', {})
    },
  },
})
