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

import {
  useDepartmentComputed,
  useDepartmentMethods,
  useDepartmentConfigComputed,
  useDepartmentConfigMethods,
  useDepartmentStore,
  useDepartmentConfigStore,
} from '../helpers.js'

describe('Department helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useDepartmentComputed', () => {
    it('returns departments ref', () => {
      const computed = useDepartmentComputed()
      expect(computed).toHaveProperty('departments')
    })

    it('returns departmentOptions ref', () => {
      const computed = useDepartmentComputed()
      expect(computed).toHaveProperty('departmentOptions')
    })
  })

  describe('useDepartmentMethods', () => {
    it('returns fetchDepartments method', () => {
      const methods = useDepartmentMethods()
      expect(methods).toHaveProperty('fetchDepartments')
      expect(typeof methods.fetchDepartments).toBe('function')
    })

    it('returns initDepartments method', () => {
      const methods = useDepartmentMethods()
      expect(methods).toHaveProperty('initDepartments')
      expect(typeof methods.initDepartments).toBe('function')
    })

    it('returns destroyDepartments method', () => {
      const methods = useDepartmentMethods()
      expect(methods).toHaveProperty('destroyDepartments')
      expect(typeof methods.destroyDepartments).toBe('function')
    })

    it('destroyDepartments resets the store', () => {
      const store = useDepartmentStore()
      store.departments = [{ id: 1, name: 'Engineering' }]
      const methods = useDepartmentMethods()
      methods.destroyDepartments()
      expect(store.departments).toEqual([])
    })
  })

  describe('useDepartmentConfigComputed', () => {
    it('returns departmentConfig ref', () => {
      const computed = useDepartmentConfigComputed()
      expect(computed).toHaveProperty('departmentConfig')
    })

    it('exposes allowedRequestLeafNode as requestOnlyLeafNodeSelectable', () => {
      const computed = useDepartmentConfigComputed()
      expect(computed).toHaveProperty('requestOnlyLeafNodeSelectable')
    })

    it('exposes allowedProblemLeafNode as problemOnlyLeafNodeSelectable', () => {
      const computed = useDepartmentConfigComputed()
      expect(computed).toHaveProperty('problemOnlyLeafNodeSelectable')
    })

    it('exposes allowedChangeLeafNode as changeOnlyLeafNodeSelectable', () => {
      const computed = useDepartmentConfigComputed()
      expect(computed).toHaveProperty('changeOnlyLeafNodeSelectable')
    })

    it('exposes allowedReleaseLeafNode as releaseOnlyLeafNodeSelectable', () => {
      const computed = useDepartmentConfigComputed()
      expect(computed).toHaveProperty('releaseOnlyLeafNodeSelectable')
    })

    it('maps the aliased flag to the underlying config getter', () => {
      const store = useDepartmentConfigStore()
      store.$patch({ departmentConfig: { id: 1, allowedRequestLeafNode: true } })
      const computed = useDepartmentConfigComputed()
      expect(computed.requestOnlyLeafNodeSelectable.value).toBe(true)
    })

    it('returns reportHierarchy ref', () => {
      const computed = useDepartmentConfigComputed()
      expect(computed).toHaveProperty('reportHierarchy')
    })
  })

  describe('useDepartmentConfigMethods', () => {
    it('returns fetchDepartmentConfig method', () => {
      const methods = useDepartmentConfigMethods()
      expect(methods).toHaveProperty('fetchDepartmentConfig')
      expect(typeof methods.fetchDepartmentConfig).toBe('function')
    })

    it('returns initDepartmentConfig method', () => {
      const methods = useDepartmentConfigMethods()
      expect(methods).toHaveProperty('initDepartmentConfig')
      expect(typeof methods.initDepartmentConfig).toBe('function')
    })

    it('returns destroyDepartmentConfig method', () => {
      const methods = useDepartmentConfigMethods()
      expect(methods).toHaveProperty('destroyDepartmentConfig')
      expect(typeof methods.destroyDepartmentConfig).toBe('function')
    })

    it('destroyDepartmentConfig resets the config store', () => {
      const store = useDepartmentConfigStore()
      store.departmentConfig = { allowedRequestLeafNode: true }
      const methods = useDepartmentConfigMethods()
      methods.destroyDepartmentConfig()
      expect(store.departmentConfig).toEqual({})
    })
  })

  describe('store re-exports', () => {
    it('exports useDepartmentStore', () => {
      expect(useDepartmentStore).toBeDefined()
      expect(typeof useDepartmentStore).toBe('function')
    })

    it('exports useDepartmentConfigStore', () => {
      expect(useDepartmentConfigStore).toBeDefined()
      expect(typeof useDepartmentConfigStore).toBe('function')
    })
  })
})
