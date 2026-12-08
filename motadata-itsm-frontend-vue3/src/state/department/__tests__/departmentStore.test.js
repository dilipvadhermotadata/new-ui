import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('../api.js', () => ({
  fetchDepartmentsApi: vi.fn().mockResolvedValue([]),
  getDepartmentsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@components/layouts/hierarchy-config/hierarchy-api', () => ({
  getHierarchyConfigApi: vi.fn().mockResolvedValue({
    allowedRequestLeafNode: false,
    allowedProblemLeafNode: false,
    allowedChangeLeafNode: false,
    allowedReleaseLeafNode: false,
    reportHierarchy: false,
  }),
}))

vi.mock('@constants', () => ({
  default: {
    DEPARTMENT: 'department',
  },
}))

import { useDepartmentStore, useDepartmentConfigStore } from '../departmentStore.js'
import { fetchDepartmentsApi } from '../api.js'
import { getHierarchyConfigApi } from '@components/layouts/hierarchy-config/hierarchy-api'

describe('useDepartmentStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useDepartmentStore()
  })

  describe('initial state', () => {
    it('initializes with empty departments array', () => {
      expect(store.departments).toEqual([])
    })
  })

  describe('departmentOptions getter', () => {
    it('returns the departments array', () => {
      store.departments = [
        { id: 1, name: 'Engineering' },
        { id: 2, name: 'HR' },
      ]
      expect(store.departmentOptions).toEqual([
        { id: 1, name: 'Engineering' },
        { id: 2, name: 'HR' },
      ])
    })

    it('returns empty array when no departments loaded', () => {
      expect(store.departmentOptions).toEqual([])
    })
  })

  describe('fetch action', () => {
    it('calls fetchDepartmentsApi', async () => {
      await store.fetch()
      expect(fetchDepartmentsApi).toHaveBeenCalledWith(false, {})
    })

    it('stores fetched departments', async () => {
      fetchDepartmentsApi.mockResolvedValueOnce([
        { id: 1, name: 'Engineering' },
        { id: 2, name: 'HR' },
      ])
      await store.fetch()
      expect(store.departments).toHaveLength(2)
    })

    it('accepts and passes params to the API', async () => {
      await store.fetch({ size: 50 })
      expect(fetchDepartmentsApi).toHaveBeenCalledWith(false, { size: 50 })
    })

    it('skips fetch when data already exists and force is not set', async () => {
      store.$patch({ departments: [{ id: 1, name: 'Engineering' }] })
      await store.fetch()
      expect(fetchDepartmentsApi).not.toHaveBeenCalled()
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ departments: [{ id: 1, name: 'Engineering' }] })
      fetchDepartmentsApi.mockResolvedValueOnce([{ id: 2, name: 'Updated' }])
      await store.fetch({ force: true })
      expect(fetchDepartmentsApi).toHaveBeenCalled()
      expect(store.departments).toHaveLength(1)
      expect(store.departments[0].name).toBe('Updated')
    })

    // Bug 43143: hierarchy config was only ever fetched by the admin drawer, so
    // the leaf-node flag read as undefined everywhere else.
    it('hydrates the hierarchy config', async () => {
      await store.fetch()
      expect(getHierarchyConfigApi).toHaveBeenCalledWith('department')
    })

    it('hydrates the hierarchy config even when departments are already cached', async () => {
      store.$patch({ departments: [{ id: 1, name: 'Engineering' }] })
      await store.fetch()
      expect(fetchDepartmentsApi).not.toHaveBeenCalled()
      expect(getHierarchyConfigApi).toHaveBeenCalledWith('department')
    })

    it('does not refetch the hierarchy config once loaded', async () => {
      const configStore = useDepartmentConfigStore()
      configStore.$patch({ departmentConfig: { id: 5, allowedRequestLeafNode: true } })
      await store.fetch()
      expect(getHierarchyConfigApi).not.toHaveBeenCalled()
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
    it('resets departments to empty array', async () => {
      fetchDepartmentsApi.mockResolvedValueOnce([{ id: 1, name: 'Engineering' }])
      await store.fetch()
      expect(store.departments).toHaveLength(1)
      store.destroy()
      expect(store.departments).toEqual([])
    })
  })
})

describe('useDepartmentConfigStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useDepartmentConfigStore()
  })

  describe('initial state', () => {
    it('initializes with empty departmentConfig', () => {
      expect(store.departmentConfig).toEqual({})
    })
  })

  describe('getters', () => {
    beforeEach(() => {
      store.departmentConfig = {
        allowedRequestLeafNode: true,
        allowedProblemLeafNode: false,
        allowedChangeLeafNode: true,
        allowedReleaseLeafNode: false,
        reportHierarchy: true,
      }
    })

    it('returns allowedRequestLeafNode from config', () => {
      expect(store.allowedRequestLeafNode).toBe(true)
    })

    it('returns allowedProblemLeafNode from config', () => {
      expect(store.allowedProblemLeafNode).toBe(false)
    })

    it('returns allowedChangeLeafNode from config', () => {
      expect(store.allowedChangeLeafNode).toBe(true)
    })

    it('returns allowedReleaseLeafNode from config', () => {
      expect(store.allowedReleaseLeafNode).toBe(false)
    })

    it('returns reportHierarchy from config', () => {
      expect(store.reportHierarchy).toBe(true)
    })
  })

  describe('fetchConfig action', () => {
    it('calls getHierarchyConfigApi with DEPARTMENT constant', async () => {
      await store.fetchConfig()
      expect(getHierarchyConfigApi).toHaveBeenCalledWith('department')
    })

    it('stores the returned config', async () => {
      getHierarchyConfigApi.mockResolvedValueOnce({
        allowedRequestLeafNode: true,
        reportHierarchy: false,
      })
      await store.fetchConfig()
      expect(store.departmentConfig.allowedRequestLeafNode).toBe(true)
    })
  })

  describe('init action', () => {
    it('calls fetchConfig when user is logged in', async () => {
      const fetchConfigSpy = vi.spyOn(store, 'fetchConfig')
      await store.init()
      expect(fetchConfigSpy).toHaveBeenCalledTimes(1)
    })

    it('does not call fetchConfig when user is not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      const fetchConfigSpy = vi.spyOn(store, 'fetchConfig')
      await store.init()
      expect(fetchConfigSpy).not.toHaveBeenCalled()
    })
  })

  describe('destroy action', () => {
    it('resets departmentConfig to empty object', async () => {
      await store.fetchConfig()
      expect(store.departmentConfig).not.toEqual({})
      store.destroy()
      expect(store.departmentConfig).toEqual({})
    })
  })
})
