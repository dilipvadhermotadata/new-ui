import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  fetchPrioritiesApi: vi.fn().mockResolvedValue([]),
  getPrioritiesApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

import { usePriorityComputed, usePriorityMethods } from '../helpers.js'
import { usePriorityStore } from '../priorityStore.js'

describe('Priority Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('usePriorityComputed', () => {
    it('returns reactive priorities ref with initial empty array', () => {
      const { priorities } = usePriorityComputed()
      expect(priorities.value).toEqual([])
    })

    it('priorities ref updates reactively when store changes', () => {
      const store = usePriorityStore()
      const { priorities } = usePriorityComputed()
      expect(priorities.value).toHaveLength(0)
      store.$patch({ priorities: [{ id: 1, name: 'High' }] })
      expect(priorities.value).toHaveLength(1)
    })

    it('returns priorityOptions getter ref with initial empty array', () => {
      const { priorityOptions } = usePriorityComputed()
      expect(priorityOptions.value).toEqual([])
    })

    it('priorityOptions ref reflects store getter reactively', () => {
      const store = usePriorityStore()
      const { priorityOptions } = usePriorityComputed()
      store.$patch({
        priorities: [
          { id: 1, name: 'High', color: '#f00', default: true, systemName: 'high' },
        ],
      })
      expect(priorityOptions.value).toHaveLength(1)
      expect(priorityOptions.value[0]).toMatchObject({ key: 1, text: 'High' })
    })

    it('returns both priorities and priorityOptions', () => {
      const computed = usePriorityComputed()
      expect(computed).toHaveProperty('priorities')
      expect(computed).toHaveProperty('priorityOptions')
    })
  })

  describe('usePriorityMethods', () => {
    it('exposes initPriorities function', () => {
      const methods = usePriorityMethods()
      expect(typeof methods.initPriorities).toBe('function')
    })

    it('exposes fetchPriorities function', () => {
      const methods = usePriorityMethods()
      expect(typeof methods.fetchPriorities).toBe('function')
    })

    it('exposes destroyPriorities function', () => {
      const methods = usePriorityMethods()
      expect(typeof methods.destroyPriorities).toBe('function')
    })

    it('destroyPriorities clears the store state', () => {
      const store = usePriorityStore()
      store.$patch({ priorities: [{ id: 1 }] })
      const { destroyPriorities } = usePriorityMethods()
      destroyPriorities()
      expect(store.priorities).toEqual([])
    })

    it('fetchPriorities updates store state', async () => {
      const { fetchPrioritiesApi } = await import('../api.js')
      fetchPrioritiesApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const store = usePriorityStore()
      const { fetchPriorities } = usePriorityMethods()
      await fetchPriorities()
      expect(store.priorities).toHaveLength(2)
    })
  })
})
