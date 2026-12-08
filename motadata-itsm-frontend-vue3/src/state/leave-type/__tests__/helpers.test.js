import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('../api.js', () => ({
  getLeaveTypeApi: vi.fn().mockResolvedValue([]),
}))

import { useLeaveTypeComputed, useLeaveTypeMethods } from '../helpers'
import { useLeaveTypeStore } from '../leaveTypeStore'

describe('Leave Type Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useLeaveTypeComputed', () => {
    it('returns reactive leaveTypes ref', () => {
      const store = useLeaveTypeStore()
      const { leaveTypes } = useLeaveTypeComputed()
      expect(leaveTypes.value).toEqual([])
      store.$patch({ leaveTypes: [{ id: 1 }] })
      expect(leaveTypes.value).toHaveLength(1)
    })

    it('returns leaveTypeOptions getter ref', () => {
      const { leaveTypeOptions } = useLeaveTypeComputed()
      expect(leaveTypeOptions.value).toEqual([])
    })

    it('returns isLeaveTypeLoaded ref', () => {
      const { isLeaveTypeLoaded } = useLeaveTypeComputed()
      expect(isLeaveTypeLoaded.value).toBe(false)
    })

    it('isLeaveTypeLoaded updates reactively', () => {
      const store = useLeaveTypeStore()
      const { isLeaveTypeLoaded } = useLeaveTypeComputed()
      store.$patch({ isLeaveTypeLoaded: true })
      expect(isLeaveTypeLoaded.value).toBe(true)
    })
  })

  describe('useLeaveTypeMethods', () => {
    it('exposes fetchLeaveTypes function', () => {
      const { fetchLeaveTypes } = useLeaveTypeMethods()
      expect(typeof fetchLeaveTypes).toBe('function')
    })

    it('exposes destroyLeaveTypes function', () => {
      const { destroyLeaveTypes } = useLeaveTypeMethods()
      expect(typeof destroyLeaveTypes).toBe('function')
    })

    it('destroyLeaveTypes clears the store', () => {
      const store = useLeaveTypeStore()
      store.$patch({ leaveTypes: [{ id: 1 }], isLeaveTypeLoaded: true })
      const { destroyLeaveTypes } = useLeaveTypeMethods()
      destroyLeaveTypes()
      expect(store.leaveTypes).toEqual([])
      expect(store.isLeaveTypeLoaded).toBe(false)
    })
  })
})
