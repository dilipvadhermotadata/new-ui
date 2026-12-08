import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  getTimezoneApi: vi.fn().mockResolvedValue([]),
}))

import { useTimezoneComputed, useTimezoneMethods } from '../helpers'
import { useTimezoneStore } from '../timezoneStore'

describe('Timezone Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useTimezoneComputed', () => {
    it('returns reactive timezoneOptions ref', () => {
      const store = useTimezoneStore()
      const { timezoneOptions } = useTimezoneComputed()
      expect(timezoneOptions.value).toEqual([])
      store.$patch({ options: [{ key: 'UTC', text: 'UTC' }] })
      expect(timezoneOptions.value).toHaveLength(1)
    })
  })

  describe('useTimezoneMethods', () => {
    it('exposes fetchTimezone function', () => {
      const { fetchTimezone } = useTimezoneMethods()
      expect(typeof fetchTimezone).toBe('function')
    })

    it('exposes initTimezone function', () => {
      const { initTimezone } = useTimezoneMethods()
      expect(typeof initTimezone).toBe('function')
    })

    it('exposes destroyTimezone function', () => {
      const { destroyTimezone } = useTimezoneMethods()
      expect(typeof destroyTimezone).toBe('function')
    })

    it('destroyTimezone clears the store', () => {
      const store = useTimezoneStore()
      store.$patch({ options: [{ key: 'UTC', text: 'UTC' }] })
      const { destroyTimezone } = useTimezoneMethods()
      destroyTimezone()
      expect(store.options).toEqual([])
    })
  })
})
