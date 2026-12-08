import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => v),
  getDecryptedPassword: vi.fn((v) => v),
}))

vi.mock('../api.js', () => ({
  getGuidedTourApi: vi.fn().mockResolvedValue({}),
  updateGuidedTourApi: vi.fn().mockResolvedValue({}),
}))

import { useGuidedTourComputed, useGuidedTourMethods } from '../helpers.js'
import { useGuidedTourStore } from '../guidedTourStore.js'

describe('Guided Tour Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useGuidedTourComputed', () => {
    it('guidedTour ref is reactive to store changes', () => {
      const store = useGuidedTourStore()
      const { guidedTour } = useGuidedTourComputed()
      expect(guidedTour.value).toEqual({})
      store.$patch({ guidedTour: { setupCompleted: true } })
      expect(guidedTour.value).toEqual({ setupCompleted: true })
    })

    it('setupCompleted ref is reactive', () => {
      const store = useGuidedTourStore()
      const { setupCompleted } = useGuidedTourComputed()
      expect(setupCompleted.value).toBeUndefined()
      store.$patch({ guidedTour: { setupCompleted: true } })
      expect(setupCompleted.value).toBe(true)
    })

    it('setupCompletedSteps ref is reactive', () => {
      const store = useGuidedTourStore()
      const { setupCompletedSteps } = useGuidedTourComputed()
      expect(setupCompletedSteps.value).toBeUndefined()
      store.$patch({ guidedTour: { setupCompletedSteps: [1, 2] } })
      expect(setupCompletedSteps.value).toEqual([1, 2])
    })

    it('setupCompletedSections ref is reactive', () => {
      const store = useGuidedTourStore()
      const { setupCompletedSections } = useGuidedTourComputed()
      expect(setupCompletedSections.value).toBeUndefined()
      store.$patch({ guidedTour: { setupCompletedSections: { config: true } } })
      expect(setupCompletedSections.value).toEqual({ config: true })
    })

    it('setupCompletedGuides ref is reactive', () => {
      const store = useGuidedTourStore()
      const { setupCompletedGuides } = useGuidedTourComputed()
      expect(setupCompletedGuides.value).toBeUndefined()
      store.$patch({ guidedTour: { setupCompletedGuides: ['guide1'] } })
      expect(setupCompletedGuides.value).toEqual(['guide1'])
    })

    it('exposes all expected computed properties', () => {
      const computed = useGuidedTourComputed()
      expect(computed).toHaveProperty('guidedTour')
      expect(computed).toHaveProperty('setupCompleted')
      expect(computed).toHaveProperty('setupCompletedSteps')
      expect(computed).toHaveProperty('setupCompletedSections')
      expect(computed).toHaveProperty('setupCompletedGuides')
    })
  })

  describe('useGuidedTourMethods', () => {
    it('exposes updateGuidedTour function', () => {
      const methods = useGuidedTourMethods()
      expect(typeof methods.updateGuidedTour).toBe('function')
    })

    it('exposes fetchGuidedTour function', () => {
      const methods = useGuidedTourMethods()
      expect(typeof methods.fetchGuidedTour).toBe('function')
    })

    it('exposes destroyGuidedTour function', () => {
      const methods = useGuidedTourMethods()
      expect(typeof methods.destroyGuidedTour).toBe('function')
    })

    it('destroyGuidedTour resets the store', () => {
      const store = useGuidedTourStore()
      store.$patch({ guidedTour: { setupCompleted: true } })
      const { destroyGuidedTour } = useGuidedTourMethods()
      destroyGuidedTour()
      expect(store.guidedTour).toEqual({})
    })

    it('fetchGuidedTour calls getGuidedTourApi', async () => {
      const { getGuidedTourApi } = await import('../api.js')
      getGuidedTourApi.mockResolvedValueOnce({ setupCompleted: false })
      const { fetchGuidedTour } = useGuidedTourMethods()
      await fetchGuidedTour()
      expect(getGuidedTourApi).toHaveBeenCalled()
    })
  })
})
