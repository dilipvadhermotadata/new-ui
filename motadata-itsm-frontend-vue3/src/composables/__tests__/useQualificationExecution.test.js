import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

import { useQualificationExecution } from '../useQualificationExecution'
import { useDepartmentStore } from '@state/department/departmentStore'
import { useLocationStore } from '@state/location/locationStore'
import { useCategoryStore } from '@state/category/categoryStore'
import { useAssetTypeStore } from '@state/asset-type/assetTypeStore'
import { useAuthStore } from '@state/auth/authStore'

describe('useQualificationExecution', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns all expected properties', () => {
    const result = useQualificationExecution()
    expect(result).toHaveProperty('departmentStore')
    expect(result).toHaveProperty('locationStore')
    expect(result).toHaveProperty('categoryStore')
    expect(result).toHaveProperty('assetTypeStore')
    expect(result).toHaveProperty('authStore')
    expect(result).toHaveProperty('departmentOptions')
    expect(result).toHaveProperty('locationOptions')
    expect(result).toHaveProperty('categoryOptions')
    expect(result).toHaveProperty('assetTypeOptions')
    expect(result).toHaveProperty('currentUser')
    expect(result).toHaveProperty('getCategoryOptionsByModule')
    expect(result).toHaveProperty('getCurrentUserWithDetails')
  })

  describe('departmentOptions', () => {
    it('returns department options from store', () => {
      const store = useDepartmentStore()
      store.$patch({ departments: [{ id: 1, name: 'IT' }] })

      const { departmentOptions } = useQualificationExecution()
      expect(departmentOptions.value).toEqual([{ id: 1, name: 'IT' }])
    })

    it('returns empty array when departments is empty', () => {
      const store = useDepartmentStore()
      store.$patch({ departments: [] })

      const { departmentOptions } = useQualificationExecution()
      expect(departmentOptions.value).toEqual([])
    })
  })

  describe('locationOptions', () => {
    it('returns location options from store', () => {
      const store = useLocationStore()
      store.$patch({ locations: [{ id: 1, name: 'HQ' }] })

      const { locationOptions } = useQualificationExecution()
      expect(locationOptions.value).toEqual([{ id: 1, name: 'HQ' }])
    })
  })

  describe('categoryOptions', () => {
    it('returns categories from store', () => {
      const store = useCategoryStore()
      store.$patch({ categories: [{ id: 1, name: 'Hardware' }] })

      const { categoryOptions } = useQualificationExecution()
      expect(categoryOptions.value).toEqual([{ id: 1, name: 'Hardware' }])
    })
  })

  describe('assetTypeOptions', () => {
    it('returns asset types from store', () => {
      const store = useAssetTypeStore()
      store.$patch({ assetTypes: [{ id: 1, name: 'Laptop' }] })

      const { assetTypeOptions } = useQualificationExecution()
      expect(assetTypeOptions.value).toEqual([{ id: 1, name: 'Laptop' }])
    })
  })

  describe('currentUser', () => {
    it('returns user from auth store', () => {
      const store = useAuthStore()
      store.$patch({ user: { id: 1, name: 'Admin' } })

      const { currentUser } = useQualificationExecution()
      expect(currentUser.value).toEqual({ id: 1, name: 'Admin' })
    })
  })

  describe('getCategoryOptionsByModule', () => {
    it('returns categories for specific module', () => {
      const store = useCategoryStore()
      store.$patch({
        categories: { request: [{ id: 1, name: 'Network' }] },
      })

      const { getCategoryOptionsByModule } = useQualificationExecution()
      expect(getCategoryOptionsByModule('request')).toEqual([{ id: 1, name: 'Network' }])
    })

    it('returns empty array when module not found', () => {
      const store = useCategoryStore()
      store.$patch({ categories: {} })

      const { getCategoryOptionsByModule } = useQualificationExecution()
      expect(getCategoryOptionsByModule('unknown')).toEqual([])
    })
  })

  describe('getCurrentUserWithDetails', () => {
    it('returns null when no user', () => {
      const store = useAuthStore()
      store.$patch({ user: null })

      const { getCurrentUserWithDetails } = useQualificationExecution()
      expect(getCurrentUserWithDetails()).toBeNull()
    })

    it('returns user with field value details spread', () => {
      const store = useAuthStore()
      store.$patch({
        user: {
          id: 1,
          name: 'Admin',
          fieldValueDetails: { department: 'IT', location: 'HQ' },
        },
        loginType: 'technician',
      })

      const { getCurrentUserWithDetails } = useQualificationExecution()
      const result = getCurrentUserWithDetails()
      expect(result.id).toBe(1)
      expect(result.name).toBe('Admin')
      expect(result.department).toBe('IT')
      expect(result.location).toBe('HQ')
    })

    it('adds groups for portal login', () => {
      const store = useAuthStore()
      store.$patch({
        user: {
          id: 1,
          requesterGroupId: [5, 10],
        },
        loginType: 'support-portal',
      })

      const { getCurrentUserWithDetails } = useQualificationExecution()
      const result = getCurrentUserWithDetails()
      expect(result.groups).toEqual([5, 10, 0])
    })

    it('uses empty array for groups when requesterGroupId is absent', () => {
      const store = useAuthStore()
      store.$patch({
        user: { id: 1 },
        loginType: 'support-portal',
      })

      const { getCurrentUserWithDetails } = useQualificationExecution()
      const result = getCurrentUserWithDetails()
      // requesterGroupId is undefined, so (undefined || []).concat([0]) → [0]
      expect(result.groups).toEqual([0])
    })
  })
})
