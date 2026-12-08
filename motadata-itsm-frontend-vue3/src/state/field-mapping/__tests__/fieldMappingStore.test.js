import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
  },
}))

const mockGetFieldMappingApi = vi.fn().mockResolvedValue([])

vi.mock('../api.js', () => ({
  getFieldMappingApi: (...args) => mockGetFieldMappingApi(...args),
}))

import { isLoggedIn } from '@utils/auth'
import { useFieldMappingStore } from '../fieldMappingStore.js'

describe('useFieldMappingStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    mockGetFieldMappingApi.mockResolvedValue([])
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useFieldMappingStore()
  })

  describe('initial state', () => {
    it('has fieldMapping as empty object', () => {
      expect(store.fieldMapping).toEqual({})
    })
  })

  describe('getters', () => {
    it('getFieldMapping returns empty array for unknown module', () => {
      expect(store.getFieldMapping('request')).toEqual([])
    })

    it('getFieldMapping returns stored data for a module', () => {
      store.$patch({ fieldMapping: { request: [{ fieldName: 'status' }] } })
      expect(store.getFieldMapping('request')).toEqual([{ fieldName: 'status' }])
    })

    it('requestFieldMapping returns empty array when not set', () => {
      expect(store.requestFieldMapping).toEqual([])
    })

    it('requestFieldMapping returns stored request field mappings', () => {
      store.$patch({ fieldMapping: { request: [{ fieldName: 'priority' }] } })
      expect(store.requestFieldMapping).toEqual([{ fieldName: 'priority' }])
    })
  })

  describe('init action', () => {
    it('calls fetch when user is logged in', async () => {
      mockGetFieldMappingApi.mockResolvedValueOnce([{ fieldName: 'status' }])
      await store.init('request')
      expect(mockGetFieldMappingApi).toHaveBeenCalledWith('request', {})
    })

    it('does not call fetch when user is not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      await store.init('request')
      expect(mockGetFieldMappingApi).not.toHaveBeenCalled()
    })
  })

  describe('fetch action', () => {
    it('calls getFieldMappingApi and stores result for module', async () => {
      const mockData = [{ fieldName: 'status', mappedField: 'State' }]
      mockGetFieldMappingApi.mockResolvedValueOnce(mockData)
      await store.fetch('request')
      expect(mockGetFieldMappingApi).toHaveBeenCalledWith('request', {})
      expect(store.fieldMapping['request']).toEqual(mockData)
    })

    it('returns the fetched data', async () => {
      const mockData = [{ fieldName: 'priority' }]
      mockGetFieldMappingApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch('problem')
      expect(result).toEqual(mockData)
    })

    it('passes extra params to getFieldMappingApi', async () => {
      mockGetFieldMappingApi.mockResolvedValueOnce([])
      await store.fetch('request', { groupId: 5 })
      expect(mockGetFieldMappingApi).toHaveBeenCalledWith('request', { groupId: 5 })
    })

    it('freezes the stored data', async () => {
      const mockData = [{ fieldName: 'status' }]
      mockGetFieldMappingApi.mockResolvedValueOnce(mockData)
      await store.fetch('request')
      expect(Object.isFrozen(store.fieldMapping['request'])).toBe(true)
    })

    it('stores different modules independently', async () => {
      mockGetFieldMappingApi.mockResolvedValueOnce([{ fieldName: 'status' }])
      mockGetFieldMappingApi.mockResolvedValueOnce([{ fieldName: 'priority' }])
      await store.fetch('request')
      await store.fetch('problem')
      expect(store.fieldMapping['request']).toEqual([{ fieldName: 'status' }])
      expect(store.fieldMapping['problem']).toEqual([{ fieldName: 'priority' }])
    })

    it('skips fetch when data already exists for module and force is not set', async () => {
      store.$patch({ fieldMapping: { request: [{ fieldName: 'status' }] } })
      const result = await store.fetch('request')
      expect(mockGetFieldMappingApi).not.toHaveBeenCalled()
      expect(result).toEqual([{ fieldName: 'status' }])
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ fieldMapping: { request: [{ fieldName: 'status' }] } })
      mockGetFieldMappingApi.mockResolvedValueOnce([{ fieldName: 'updated' }])
      const result = await store.fetch('request', { force: true })
      expect(mockGetFieldMappingApi).toHaveBeenCalled()
      expect(result).toEqual([{ fieldName: 'updated' }])
    })
  })

  describe('requestFieldMappingFetch action', () => {
    it('calls fetch with Constants.REQUEST module', async () => {
      mockGetFieldMappingApi.mockResolvedValueOnce([{ fieldName: 'status' }])
      await store.requestFieldMappingFetch()
      expect(mockGetFieldMappingApi).toHaveBeenCalledWith('request', {})
    })

    it('passes params to fetch', async () => {
      mockGetFieldMappingApi.mockResolvedValueOnce([])
      await store.requestFieldMappingFetch({ groupId: 10 })
      expect(mockGetFieldMappingApi).toHaveBeenCalledWith('request', { groupId: 10 })
    })
  })

  describe('destroy action', () => {
    it('resets fieldMapping to empty object', () => {
      store.$patch({ fieldMapping: { request: [{ fieldName: 'status' }] } })
      store.destroy()
      expect(store.fieldMapping).toEqual({})
    })
  })
})
