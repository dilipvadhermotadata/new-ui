import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => ({ ...u, text: u.name })),
  transformUserForVuex: vi.fn((u) => u),
}))

vi.mock('../api.js', () => ({
  fetchTechniciansApi: vi.fn().mockResolvedValue({ users: [], total: 0 }),
}))

import { useTechnicianStore } from '../technicianStore.js'
import { fetchTechniciansApi } from '../api.js'

describe('useTechnicianStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useTechnicianStore()
  })

  describe('initial state', () => {
    it('initializes with empty users array', () => {
      expect(store.users).toEqual([])
    })

    it('initializes with null total', () => {
      expect(store.total).toBeNull()
    })
  })

  describe('technicianOptions getter', () => {
    it('always includes an unassigned entry with key 0', () => {
      store.users = []
      const options = store.technicianOptions
      expect(options).toHaveLength(1)
      expect(options[0].key).toBe(0)
      expect(options[0].id).toBe(0)
    })

    it('includes unassigned entry with avatar type icon', () => {
      store.users = []
      const options = store.technicianOptions
      expect(options[0].avatarType).toBe('icon')
      expect(options[0].avatar).toBe('user')
    })

    it('includes users after the unassigned entry', () => {
      store.users = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ]
      const options = store.technicianOptions
      expect(options).toHaveLength(3) // 1 unassigned + 2 users
      expect(options[0].key).toBe(0)
    })

    it('maps each user through transformTechnicianPickerOptions', async () => {
      const { transformTechnicianPickerOptions } = await import('@data/user')
      store.users = [{ id: 1, name: 'Alice' }]
      const options = store.technicianOptions
      expect(transformTechnicianPickerOptions).toHaveBeenCalledTimes(1)
      expect(transformTechnicianPickerOptions).toHaveBeenCalledWith(
        { id: 1, name: 'Alice' },
        0,
        expect.any(Array)
      )
    })

    it('unassigned entry has isTenant false', () => {
      const options = store.technicianOptions
      expect(options[0].isTenant).toBe(false)
    })

    it('unassigned entry has null email', () => {
      const options = store.technicianOptions
      expect(options[0].email).toBeNull()
    })
  })

  describe('technician getter', () => {
    it('returns user by id when found', () => {
      store.users = [
        { id: 1, name: 'Alice' },
        { id: 2, name: 'Bob' },
      ]
      expect(store.technician(1)).toEqual({ id: 1, name: 'Alice' })
    })

    it('returns empty object when user not found', () => {
      store.users = [{ id: 1, name: 'Alice' }]
      expect(store.technician(99)).toEqual({})
    })

    it('returns empty object when users array is empty', () => {
      expect(store.technician(1)).toEqual({})
    })
  })

  describe('fetch action', () => {
    it('calls fetchTechniciansApi', async () => {
      await store.fetch()
      expect(fetchTechniciansApi).toHaveBeenCalledTimes(1)
    })

    it('sets users from API response', async () => {
      fetchTechniciansApi.mockResolvedValueOnce({
        users: [
          { id: 1, name: 'Alice' },
          { id: 2, name: 'Bob' },
        ],
        total: 2,
      })
      await store.fetch()
      expect(store.users).toHaveLength(2)
      expect(store.users[0].id).toBe(1)
    })

    it('sets total from API response', async () => {
      fetchTechniciansApi.mockResolvedValueOnce({ users: [], total: 42 })
      await store.fetch()
      expect(store.total).toBe(42)
    })

    it('passes params to fetchTechniciansApi', async () => {
      await store.fetch({ groupId: 5 })
      expect(fetchTechniciansApi).toHaveBeenCalledWith({ groupId: 5 })
    })

    it('skips fetch when data already exists and force is not set', async () => {
      store.$patch({ users: [{ id: 1, name: 'Alice' }] })
      await store.fetch()
      expect(fetchTechniciansApi).not.toHaveBeenCalled()
    })

    it('replaces previous data when force is true', async () => {
      store.$patch({ users: [{ id: 1, name: 'Alice' }] })
      fetchTechniciansApi.mockResolvedValueOnce({
        users: [{ id: 2, name: 'Bob' }],
        total: 1,
      })
      await store.fetch({ force: true })
      expect(store.users).toHaveLength(1)
      expect(store.users[0].name).toBe('Bob')
    })
  })

  describe('init action', () => {
    it('calls fetch when user is logged in', async () => {
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('does not call fetch when user is not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const fetchSpy = vi.spyOn(store, 'fetch')
      await store.init()
      expect(fetchSpy).not.toHaveBeenCalled()
    })
  })

  describe('destroy action', () => {
    it('resets users to empty array', async () => {
      fetchTechniciansApi.mockResolvedValueOnce({
        users: [{ id: 1, name: 'Alice' }],
        total: 1,
      })
      await store.fetch()
      expect(store.users).toHaveLength(1)
      store.destroy()
      expect(store.users).toEqual([])
    })

    it('resets total to null', async () => {
      fetchTechniciansApi.mockResolvedValueOnce({ users: [], total: 10 })
      await store.fetch()
      store.destroy()
      expect(store.total).toBeNull()
    })
  })
})
