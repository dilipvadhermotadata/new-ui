import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getTimezoneApi: vi.fn().mockResolvedValue([]),
}))

import { useTimezoneStore } from '../timezoneStore'

describe('useTimezoneStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useTimezoneStore()
  })

  describe('initial state', () => {
    it('has empty options array', () => {
      expect(store.options).toEqual([])
    })
  })

  describe('getters', () => {
    it('timezoneOptions returns options array', () => {
      store.$patch({ options: [{ key: 'UTC', text: 'UTC' }] })
      expect(store.timezoneOptions).toHaveLength(1)
      expect(store.timezoneOptions[0]).toMatchObject({ key: 'UTC', text: 'UTC' })
    })

    it('timezoneOptions returns empty array when no options', () => {
      expect(store.timezoneOptions).toEqual([])
    })
  })

  describe('actions', () => {
    it('init fetches when logged in', async () => {
      const { getTimezoneApi } = await import('../api.js')
      getTimezoneApi.mockResolvedValueOnce([{ key: 'UTC', text: 'UTC' }])
      await store.init()
      expect(getTimezoneApi).toHaveBeenCalled()
    })

    it('init skips fetch when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const { getTimezoneApi } = await import('../api.js')
      await store.init()
      expect(getTimezoneApi).not.toHaveBeenCalled()
    })

    it('fetch calls API and updates options', async () => {
      const { getTimezoneApi } = await import('../api.js')
      getTimezoneApi.mockResolvedValueOnce([
        { key: 'UTC', text: 'UTC' },
        { key: 'America/New_York', text: 'Eastern Time' },
      ])
      await store.fetch()
      expect(store.options).toHaveLength(2)
    })

    it('fetch returns data', async () => {
      const { getTimezoneApi } = await import('../api.js')
      const mockData = [{ key: 'UTC', text: 'UTC' }]
      getTimezoneApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })

    it('destroy clears options', () => {
      store.$patch({ options: [{ key: 'UTC', text: 'UTC' }] })
      store.destroy()
      expect(store.options).toEqual([])
    })
  })
})
