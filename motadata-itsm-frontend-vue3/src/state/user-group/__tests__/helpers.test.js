import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('../api.js', () => ({
  fetchUserGroupsApi: vi.fn().mockResolvedValue([]),
  getUserGroupsApi: vi.fn().mockResolvedValue([]),
  fetchAllUserGroupsListApi: vi.fn().mockResolvedValue([]),
}))

import { useUserGroupComputed, useUserGroupMethods } from '../helpers'
import { useUserGroupStore } from '../userGroupStore'

describe('User Group Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useUserGroupComputed', () => {
    it('returns reactive requesterGroups ref', () => {
      const store = useUserGroupStore()
      const { requesterGroups } = useUserGroupComputed()
      expect(requesterGroups.value).toEqual([])
      store.$patch({ requesterGroups: [{ id: 1, name: 'Group A' }] })
      expect(requesterGroups.value).toHaveLength(1)
    })

    it('returns reactive technicianGroups ref', () => {
      const store = useUserGroupStore()
      const { technicianGroups } = useUserGroupComputed()
      expect(technicianGroups.value).toEqual([])
      store.$patch({ technicianGroups: [{ id: 2 }] })
      expect(technicianGroups.value).toHaveLength(1)
    })

    it('returns reactive userGroups ref', () => {
      const store = useUserGroupStore()
      const { userGroups } = useUserGroupComputed()
      expect(userGroups.value).toEqual([])
      store.$patch({ userGroups: [{ id: 3 }] })
      expect(userGroups.value).toHaveLength(1)
    })

    it('returns requesterGroupsOptions getter ref', () => {
      const { requesterGroupsOptions } = useUserGroupComputed()
      // Always has unassigned entry
      expect(requesterGroupsOptions.value).toHaveLength(1)
      expect(requesterGroupsOptions.value[0]).toMatchObject({ key: 0, id: 0 })
    })
  })

  describe('useUserGroupMethods', () => {
    it('exposes fetchRequesterGroups function', () => {
      const { fetchRequesterGroups } = useUserGroupMethods()
      expect(typeof fetchRequesterGroups).toBe('function')
    })

    it('exposes fetchTechnicianGroups function', () => {
      const { fetchTechnicianGroups } = useUserGroupMethods()
      expect(typeof fetchTechnicianGroups).toBe('function')
    })

    it('exposes fetchUserGroups function', () => {
      const { fetchUserGroups } = useUserGroupMethods()
      expect(typeof fetchUserGroups).toBe('function')
    })

    it('exposes initUserGroups function', () => {
      const { initUserGroups } = useUserGroupMethods()
      expect(typeof initUserGroups).toBe('function')
    })

    it('exposes destroyUserGroups function', () => {
      const { destroyUserGroups } = useUserGroupMethods()
      expect(typeof destroyUserGroups).toBe('function')
    })

    it('destroyUserGroups clears the store', () => {
      const store = useUserGroupStore()
      store.$patch({
        requesterGroups: [{ id: 1 }],
        technicianGroups: [{ id: 2 }],
        userGroups: [{ id: 3 }],
      })
      const { destroyUserGroups } = useUserGroupMethods()
      destroyUserGroups()
      expect(store.requesterGroups).toEqual([])
      expect(store.technicianGroups).toEqual([])
      expect(store.userGroups).toEqual([])
    })
  })
})
