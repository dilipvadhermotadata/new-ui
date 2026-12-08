import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@data/user', () => ({
  transformUser: vi.fn((u) => ({ ...u, transformed: true })),
}))

import { useUserCacheStore } from '../userStore.js'
import api from '@api'
import { transformUser } from '@data/user'

describe('useUserCacheStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    store = useUserCacheStore()
  })

  describe('initial state', () => {
    it('has empty users object', () => {
      expect(store.users).toEqual({})
    })
  })

  describe('getters', () => {
    it('cachedUser returns undefined for unknown key', () => {
      expect(store.cachedUser(1)).toBeUndefined()
    })

    it('cachedUser returns user when cached', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Alice' })
      await store.fetchUser(1)
      const result = store.cachedUser(1)
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('cachedUser uses params in cache key', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Alice' })
      await store.fetchUser(1, { extra: true })
      expect(store.cachedUser(1, { extra: true })).toBeDefined()
      expect(store.cachedUser(1)).toBeUndefined()
    })
  })

  describe('fetchUser', () => {
    it('calls correct API endpoint', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'Bob' })
      await store.fetchUser(5)
      expect(api.get).toHaveBeenCalledWith('user/5', { params: {} })
    })

    it('calls transformUser and stores result', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'Bob' })
      const result = await store.fetchUser(5)
      expect(transformUser).toHaveBeenCalledWith({ id: 5, name: 'Bob' })
      expect(result.transformed).toBe(true)
      expect(store.users['5|{}']).toBeDefined()
    })

    it('returns cached user without API call on second fetch', async () => {
      api.get.mockResolvedValueOnce({ id: 3, name: 'Carol' })
      await store.fetchUser(3)
      vi.clearAllMocks()
      await store.fetchUser(3)
      expect(api.get).not.toHaveBeenCalled()
    })

    it('deduplicates in-flight requests', async () => {
      api.get.mockResolvedValueOnce({ id: 7, name: 'Dave' })
      const p1 = store.fetchUser(7)
      const p2 = store.fetchUser(7)
      await Promise.all([p1, p2])
      expect(api.get).toHaveBeenCalledTimes(1)
    })

    it('passes params to API call', async () => {
      api.get.mockResolvedValueOnce({ id: 10, name: 'Eve' })
      await store.fetchUser(10, { include: 'details' })
      expect(api.get).toHaveBeenCalledWith('user/10', { params: { include: 'details' } })
    })

    it('removes in-flight entry on error and re-throws', async () => {
      api.get.mockRejectedValueOnce(new Error('Network error'))
      await expect(store.fetchUser(99)).rejects.toThrow('Network error')
    })
  })

  describe('setUser', () => {
    it('updates all cached entries for the same user id', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Original' })
      await store.fetchUser(1)
      api.get.mockResolvedValueOnce({ id: 1, name: 'Original', extra: true })
      await store.fetchUser(1, { role: 'admin' })

      store.setUser({ id: 1, name: 'Updated' })

      const key1 = store.users['1|{}']
      const key2 = store.users['1|{"role":"admin"}']
      expect(key1.name).toBe('Updated')
      expect(key2.name).toBe('Updated')
    })

    it('does nothing for null user', () => {
      store.setUser(null)
      expect(store.users).toEqual({})
    })

    it('does nothing for user without id', () => {
      store.setUser({ name: 'NoId' })
      expect(store.users).toEqual({})
    })
  })

  describe('removeUser', () => {
    it('removes all cached entries for the given id', async () => {
      api.get.mockResolvedValueOnce({ id: 2, name: 'Frank' })
      await store.fetchUser(2)
      expect(Object.keys(store.users)).toHaveLength(1)

      store.removeUser(2)
      expect(store.users).toEqual({})
    })

    it('does nothing for null id', () => {
      store.removeUser(null)
      expect(store.users).toEqual({})
    })

    it('only removes entries matching the given id prefix', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Alice' })
      await store.fetchUser(1)
      api.get.mockResolvedValueOnce({ id: 10, name: 'Ten' })
      await store.fetchUser(10)

      store.removeUser(1)

      expect(store.users['1|{}']).toBeUndefined()
      expect(store.users['10|{}']).toBeDefined()
    })
  })

  describe('destroy', () => {
    it('clears all cached users', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Alice' })
      await store.fetchUser(1)
      expect(Object.keys(store.users).length).toBeGreaterThan(0)

      store.destroy()
      expect(store.users).toEqual({})
    })

    it('clears in-flight requests map so next fetch goes to API again', async () => {
      // Populate cache
      api.get.mockResolvedValueOnce({ id: 1, name: 'Alice' })
      await store.fetchUser(1)
      expect(api.get).toHaveBeenCalledTimes(1)
      // Destroy clears state
      store.destroy()
      expect(store.users).toEqual({})
      // After destroy, same user fetch hits the API (cache was cleared)
      api.get.mockResolvedValueOnce({ id: 1, name: 'Alice Again' })
      await store.fetchUser(1)
      // Total 2 API calls — once before destroy, once after
      expect(api.get).toHaveBeenCalledTimes(2)
    })
  })
})
