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

import { useUserGroupStore } from '../userGroupStore'

describe('useUserGroupStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useUserGroupStore()
  })

  describe('initial state', () => {
    it('has empty requesterGroups', () => {
      expect(store.requesterGroups).toEqual([])
    })

    it('has empty technicianGroups', () => {
      expect(store.technicianGroups).toEqual([])
    })

    it('has empty userGroups', () => {
      expect(store.userGroups).toEqual([])
    })
  })

  describe('getters', () => {
    it('requesterGroupsOptions always includes unassigned entry', () => {
      const opts = store.requesterGroupsOptions
      expect(opts[0]).toMatchObject({ key: 0, id: 0 })
    })

    it('technicianGroupsOptions always includes unassigned entry', () => {
      const opts = store.technicianGroupsOptions
      expect(opts[0]).toMatchObject({ key: 0, id: 0 })
    })

    it('userGroupsOptions always includes unassigned entry', () => {
      const opts = store.userGroupsOptions
      expect(opts[0]).toMatchObject({ key: 0, id: 0 })
    })

    it('requesterGroupsOptions appends requester groups', () => {
      store.$patch({ requesterGroups: [{ id: 1, name: 'Group A' }] })
      const opts = store.requesterGroupsOptions
      expect(opts).toHaveLength(2)
      expect(opts[1]).toMatchObject({ key: 1, text: 'Group A' })
    })

    it('technicianGroupsOptions appends technician groups', () => {
      store.$patch({ technicianGroups: [{ id: 10, name: 'Tech A' }] })
      const opts = store.technicianGroupsOptions
      expect(opts).toHaveLength(2)
      expect(opts[1]).toMatchObject({ key: 10, text: 'Tech A' })
    })

    it('userGroupsOptions appends user groups', () => {
      store.$patch({ userGroups: [{ id: 20, name: 'All Users' }] })
      const opts = store.userGroupsOptions
      expect(opts).toHaveLength(2)
      expect(opts[1]).toMatchObject({ key: 20, text: 'All Users' })
    })

    it('getRequesterGroupById finds group by id', () => {
      store.$patch({
        requesterGroups: [
          { id: 1, name: 'Group A' },
          { id: 2, name: 'Group B' },
        ],
      })
      const group = store.getRequesterGroupById(2)
      expect(group).toMatchObject({ id: 2, name: 'Group B' })
    })

    it('getRequesterGroupById returns undefined when not found', () => {
      expect(store.getRequesterGroupById(999)).toBeUndefined()
    })

    it('getTechnicianGroupById finds group by id', () => {
      store.$patch({ technicianGroups: [{ id: 5, name: 'Tech Group' }] })
      expect(store.getTechnicianGroupById(5)).toMatchObject({ id: 5 })
    })

    it('getUserGroupById finds group by id', () => {
      store.$patch({ userGroups: [{ id: 3, name: 'All Group' }] })
      expect(store.getUserGroupById(3)).toMatchObject({ id: 3 })
    })
  })

  describe('actions', () => {
    it('init fetches all groups when logged in', async () => {
      const { fetchUserGroupsApi, fetchAllUserGroupsListApi } = await import('../api.js')
      await store.init()
      expect(fetchUserGroupsApi).toHaveBeenCalledTimes(2)
      expect(fetchAllUserGroupsListApi).toHaveBeenCalledTimes(1)
    })

    it('init skips fetch when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const { fetchUserGroupsApi } = await import('../api.js')
      await store.init()
      expect(fetchUserGroupsApi).not.toHaveBeenCalled()
    })

    it('fetchRequesterGroups updates requesterGroups', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      fetchUserGroupsApi.mockResolvedValueOnce([{ id: 1, name: 'Req Group' }])
      await store.fetchRequesterGroups()
      expect(store.requesterGroups).toHaveLength(1)
    })

    it('fetchTechnicianGroups updates technicianGroups', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      fetchUserGroupsApi.mockResolvedValueOnce([{ id: 2, name: 'Tech Group' }])
      await store.fetchTechnicianGroups()
      expect(store.technicianGroups).toHaveLength(1)
    })

    it('fetchUserGroups updates userGroups', async () => {
      const { fetchAllUserGroupsListApi } = await import('../api.js')
      fetchAllUserGroupsListApi.mockResolvedValueOnce([{ id: 3, name: 'All Group' }])
      await store.fetchUserGroups()
      expect(store.userGroups).toHaveLength(1)
    })

    it('fetchRequesterGroups skips when data exists and force not set', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      store.$patch({ requesterGroups: [{ id: 1, name: 'Existing' }] })
      await store.fetchRequesterGroups()
      expect(fetchUserGroupsApi).not.toHaveBeenCalled()
    })

    it('fetchRequesterGroups refetches when force is true', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      store.$patch({ requesterGroups: [{ id: 1, name: 'Existing' }] })
      fetchUserGroupsApi.mockResolvedValueOnce([{ id: 2, name: 'New' }])
      await store.fetchRequesterGroups({ force: true })
      expect(fetchUserGroupsApi).toHaveBeenCalledWith('requester', {})
      expect(store.requesterGroups).toHaveLength(1)
      expect(store.requesterGroups[0].name).toBe('New')
    })

    it('fetchRequesterGroups collapses concurrent calls into one request', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      fetchUserGroupsApi.mockResolvedValueOnce([{ id: 1, name: 'Req Group' }])
      await Promise.all([
        store.fetchRequesterGroups(),
        store.fetchRequesterGroups(),
        store.fetchRequesterGroups(),
      ])
      expect(fetchUserGroupsApi).toHaveBeenCalledTimes(1)
      expect(store.requesterGroups).toHaveLength(1)
    })

    it('fetchTechnicianGroups skips when data exists and force not set', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      store.$patch({ technicianGroups: [{ id: 1, name: 'Existing' }] })
      await store.fetchTechnicianGroups()
      expect(fetchUserGroupsApi).not.toHaveBeenCalled()
    })

    it('fetchTechnicianGroups refetches when force is true', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      store.$patch({ technicianGroups: [{ id: 1, name: 'Existing' }] })
      fetchUserGroupsApi.mockResolvedValueOnce([{ id: 3, name: 'Updated' }])
      await store.fetchTechnicianGroups({ force: true })
      expect(fetchUserGroupsApi).toHaveBeenCalledWith('technician', {})
      expect(store.technicianGroups).toHaveLength(1)
    })

    it('fetchUserGroups skips when data exists and force not set', async () => {
      const { fetchAllUserGroupsListApi } = await import('../api.js')
      store.$patch({ userGroups: [{ id: 1, name: 'Existing' }] })
      await store.fetchUserGroups()
      expect(fetchAllUserGroupsListApi).not.toHaveBeenCalled()
    })

    it('fetchUserGroups refetches when force is true', async () => {
      const { fetchAllUserGroupsListApi } = await import('../api.js')
      store.$patch({ userGroups: [{ id: 1, name: 'Existing' }] })
      fetchAllUserGroupsListApi.mockResolvedValueOnce([{ id: 5, name: 'Updated All' }])
      await store.fetchUserGroups({ force: true })
      expect(fetchAllUserGroupsListApi).toHaveBeenCalledWith({})
      expect(store.userGroups).toHaveLength(1)
    })

    it('destroy clears all groups', () => {
      store.$patch({
        requesterGroups: [{ id: 1 }],
        technicianGroups: [{ id: 2 }],
        userGroups: [{ id: 3 }],
      })
      store.destroy()
      expect(store.requesterGroups).toEqual([])
      expect(store.technicianGroups).toEqual([])
      expect(store.userGroups).toEqual([])
    })

    it('drops a fetch that lands after destroy', async () => {
      const { fetchUserGroupsApi } = await import('../api.js')
      let release
      fetchUserGroupsApi.mockReturnValueOnce(
        new Promise((resolve) => {
          release = () => resolve([{ id: 1, name: 'Previous tenant' }])
        })
      )

      const inflight = store.fetchRequesterGroups({ force: true })
      store.destroy()
      release()
      await inflight

      expect(store.requesterGroups).toEqual([])
    })
  })
})
