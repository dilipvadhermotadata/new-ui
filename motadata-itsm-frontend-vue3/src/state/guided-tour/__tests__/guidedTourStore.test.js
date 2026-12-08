import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => v),
  getDecryptedPassword: vi.fn((v) => v),
}))

const mockGetGuidedTourApi = vi.fn().mockResolvedValue({})
const mockUpdateGuidedTourApi = vi.fn().mockResolvedValue({})

vi.mock('../api.js', () => ({
  getGuidedTourApi: (...args) => mockGetGuidedTourApi(...args),
  updateGuidedTourApi: (...args) => mockUpdateGuidedTourApi(...args),
}))

import { useGuidedTourStore } from '../guidedTourStore.js'

describe('useGuidedTourStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    mockGetGuidedTourApi.mockResolvedValue({})
    mockUpdateGuidedTourApi.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useGuidedTourStore()
  })

  describe('initial state', () => {
    it('has guidedTour as empty object when localStorage is empty', () => {
      expect(store.guidedTour).toEqual({})
    })

    it('loads guidedTour from localStorage when valid data exists', () => {
      window.localStorage.clear()
      const savedData = { setupCompleted: true, setupCompletedGuides: ['intro'] }
      window.localStorage.setItem('guidedTour', JSON.stringify(savedData))
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = useGuidedTourStore()
      expect(freshStore.guidedTour).toEqual(savedData)
    })

    it('falls back to empty object when localStorage has invalid JSON', () => {
      window.localStorage.clear()
      window.localStorage.setItem('guidedTour', '{invalid-json')
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = useGuidedTourStore()
      // getSavedState returns null on parse error, fallback is {}
      expect(freshStore.guidedTour).toEqual({})
    })
  })

  describe('getters', () => {
    it('setupCompleted returns undefined when not set', () => {
      expect(store.setupCompleted).toBeUndefined()
    })

    it('setupCompleted returns stored value', () => {
      store.$patch({ guidedTour: { setupCompleted: true } })
      expect(store.setupCompleted).toBe(true)
    })

    it('setupCompletedGuides returns undefined when not set', () => {
      expect(store.setupCompletedGuides).toBeUndefined()
    })

    it('setupCompletedGuides returns stored value', () => {
      store.$patch({ guidedTour: { setupCompletedGuides: ['intro', 'setup'] } })
      expect(store.setupCompletedGuides).toEqual(['intro', 'setup'])
    })

    it('setupCompletedSections returns undefined when not set', () => {
      expect(store.setupCompletedSections).toBeUndefined()
    })

    it('setupCompletedSections returns stored value', () => {
      store.$patch({ guidedTour: { setupCompletedSections: { section1: true } } })
      expect(store.setupCompletedSections).toEqual({ section1: true })
    })

    it('setupCompletedSteps returns undefined when not set', () => {
      expect(store.setupCompletedSteps).toBeUndefined()
    })

    it('setupCompletedSteps returns stored value', () => {
      store.$patch({ guidedTour: { setupCompletedSteps: [1, 2, 3] } })
      expect(store.setupCompletedSteps).toEqual([1, 2, 3])
    })
  })

  describe('fetch action', () => {
    it('calls getGuidedTourApi and updates guidedTour state', async () => {
      const mockData = { setupCompleted: false, setupCompletedGuides: [] }
      mockGetGuidedTourApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(mockGetGuidedTourApi).toHaveBeenCalled()
      expect(store.guidedTour).toEqual(mockData)
    })

    it('saves state to localStorage after fetch', async () => {
      mockGetGuidedTourApi.mockResolvedValueOnce({ setupCompleted: true })
      await store.fetch()
      expect(window.localStorage.getItem('guidedTour')).not.toBeNull()
    })

    it('passes params to getGuidedTourApi', async () => {
      mockGetGuidedTourApi.mockResolvedValueOnce({})
      await store.fetch({ extra: true })
      expect(mockGetGuidedTourApi).toHaveBeenCalledWith({ extra: true })
    })
  })

  describe('updateGuidedTour action', () => {
    it('calls updateGuidedTourApi with payload', async () => {
      const payload = { setupCompleted: true }
      mockUpdateGuidedTourApi.mockResolvedValueOnce({ setupCompleted: true })
      mockGetGuidedTourApi.mockResolvedValueOnce({ setupCompleted: true })
      await store.updateGuidedTour(payload)
      expect(mockUpdateGuidedTourApi).toHaveBeenCalledWith(payload)
    })

    it('calls fetch again after updating', async () => {
      const updatedData = { setupCompleted: true }
      mockUpdateGuidedTourApi.mockResolvedValueOnce(updatedData)
      mockGetGuidedTourApi.mockResolvedValueOnce(updatedData)
      await store.updateGuidedTour({ setupCompleted: true })
      expect(mockGetGuidedTourApi).toHaveBeenCalled()
    })

    it('saves state to localStorage after update', async () => {
      mockUpdateGuidedTourApi.mockResolvedValueOnce({ setupCompleted: true })
      mockGetGuidedTourApi.mockResolvedValueOnce({ setupCompleted: true })
      await store.updateGuidedTour({})
      expect(window.localStorage.getItem('guidedTour')).not.toBeNull()
    })
  })

  describe('destroy action', () => {
    it('resets guidedTour to empty object', () => {
      store.$patch({ guidedTour: { setupCompleted: true } })
      store.destroy()
      expect(store.guidedTour).toEqual({})
    })

    it('saves empty object to localStorage', () => {
      store.destroy()
      const saved = window.localStorage.getItem('guidedTour')
      expect(saved).not.toBeNull()
    })
  })
})
