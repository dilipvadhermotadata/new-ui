import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getLeaveTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useLeaveTypeStore } from '../leaveTypeStore'

describe('useLeaveTypeStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useLeaveTypeStore()
  })

  describe('initial state', () => {
    it('has empty leaveTypes array', () => {
      expect(store.leaveTypes).toEqual([])
    })

    it('is not loaded initially', () => {
      expect(store.isLeaveTypeLoaded).toBe(false)
    })
  })

  describe('getters', () => {
    it('leaveTypeOptions returns leaveTypes directly', () => {
      const types = [{ id: 1, text: 'Sick Leave' }]
      store.$patch({ leaveTypes: types })
      expect(store.leaveTypeOptions).toEqual(types)
    })

    it('leaveTypeOptions returns empty array when no types', () => {
      expect(store.leaveTypeOptions).toEqual([])
    })
  })

  describe('actions', () => {
    it('fetch calls API with archived=true', async () => {
      const { getLeaveTypeApi } = await import('../api.js')
      getLeaveTypeApi.mockResolvedValueOnce([])
      await store.fetch()
      expect(getLeaveTypeApi).toHaveBeenCalledWith(true)
    })

    it('fetch updates leaveTypes and sets isLeaveTypeLoaded=true', async () => {
      const { getLeaveTypeApi } = await import('../api.js')
      getLeaveTypeApi.mockResolvedValueOnce([{ id: 1, text: 'Sick' }, { id: 2, text: 'Casual' }])
      await store.fetch()
      expect(store.leaveTypes).toHaveLength(2)
      expect(store.isLeaveTypeLoaded).toBe(true)
    })

    it('destroy clears leaveTypes and resets isLeaveTypeLoaded', () => {
      store.$patch({ leaveTypes: [{ id: 1 }], isLeaveTypeLoaded: true })
      store.destroy()
      expect(store.leaveTypes).toEqual([])
      expect(store.isLeaveTypeLoaded).toBe(false)
    })
  })
})
