import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => ({ ...u, text: u.name })),
  transformUserForVuex: vi.fn((u) => u),
}))

vi.mock('../api.js', () => ({
  fetchTechniciansApi: vi.fn().mockResolvedValue({ users: [], total: 0 }),
}))

import { useTechnicianComputed, useTechnicianMethods, useTechnicianStore } from '../helpers.js'

describe('Technician helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useTechnicianComputed', () => {
    it('returns users ref', () => {
      const computed = useTechnicianComputed()
      expect(computed).toHaveProperty('users')
    })

    it('returns total ref', () => {
      const computed = useTechnicianComputed()
      expect(computed).toHaveProperty('total')
    })

    it('returns technicianOptions ref', () => {
      const computed = useTechnicianComputed()
      expect(computed).toHaveProperty('technicianOptions')
    })

    it('returns technician ref', () => {
      const computed = useTechnicianComputed()
      expect(computed).toHaveProperty('technician')
    })

    it('technicianOptions.value always includes unassigned entry', () => {
      const computed = useTechnicianComputed()
      const options = computed.technicianOptions.value
      expect(options[0].key).toBe(0)
    })
  })

  describe('useTechnicianMethods', () => {
    it('returns fetchTechnicians method', () => {
      const methods = useTechnicianMethods()
      expect(methods).toHaveProperty('fetchTechnicians')
      expect(typeof methods.fetchTechnicians).toBe('function')
    })

    it('returns destroyTechnicians method', () => {
      const methods = useTechnicianMethods()
      expect(methods).toHaveProperty('destroyTechnicians')
      expect(typeof methods.destroyTechnicians).toBe('function')
    })

    it('returns initTechnicians method', () => {
      const methods = useTechnicianMethods()
      expect(methods).toHaveProperty('initTechnicians')
      expect(typeof methods.initTechnicians).toBe('function')
    })

    it('destroyTechnicians resets the store', () => {
      const store = useTechnicianStore()
      store.users = [{ id: 1, name: 'Alice' }]
      store.total = 1
      const methods = useTechnicianMethods()
      methods.destroyTechnicians()
      expect(store.users).toEqual([])
      expect(store.total).toBeNull()
    })
  })

  describe('useTechnicianStore re-export', () => {
    it('exports useTechnicianStore', () => {
      expect(useTechnicianStore).toBeDefined()
      expect(typeof useTechnicianStore).toBe('function')
    })
  })
})
