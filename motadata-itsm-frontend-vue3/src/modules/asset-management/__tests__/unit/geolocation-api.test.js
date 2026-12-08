import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
  transformAvailableQualification: vi.fn((d) => d),
  transformBatchQualForServer: vi.fn((q, op) => ({ batch: q, op })),
}))

vi.mock('@data/geolocation', () => ({
  transformGeolocationPreferences: vi.fn((d) => d),
  transformGeolocationPreferencesForServer: vi.fn((d) => d),
  transformGeolocationHistoryPreferences: vi.fn((d) => d),
  transformGeolocationHistoryPreferencesForServer: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getGeolocationPreferencesApi,
  updateGeolocationPreferencesApi,
  getGeolocationHistoryPreferencesApi,
  createGeolocationHistoryPreferencesApi,
  updateGeolocationHistoryPreferencesApi,
  deleteGeolocationHistoryPreferencesApi,
} from '../../api/geolocation-api'

import api from '@api'

describe('geolocation API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getGeolocationPreferencesApi', () => {
    it('GETs /asset/geo/preference and transforms response', async () => {
      api.get.mockResolvedValueOnce({ enabled: true })
      const result = await getGeolocationPreferencesApi()
      expect(api.get).toHaveBeenCalledWith('/asset/geo/preference')
      expect(result).toHaveProperty('enabled', true)
    })
  })

  describe('updateGeolocationPreferencesApi', () => {
    it('patches /asset/geo/preference with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ enabled: false })
      const result = await updateGeolocationPreferencesApi({ enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/geo/preference',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('enabled', false)
    })

    it('includes message option', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateGeolocationPreferencesApi({ enabled: true })
      const [, , options] = api.patch.mock.calls[0]
      expect(options).toHaveProperty('message')
    })
  })

  describe('getGeolocationHistoryPreferencesApi', () => {
    it('posts to /asset/geo/historypreference/search/byqual with empty body', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getGeolocationHistoryPreferencesApi(10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/geo/historypreference/search/byqual',
        {},
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 1)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGeolocationHistoryPreferencesApi(undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('uses provided offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGeolocationHistoryPreferencesApi(10, 30)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.offset).toBe(30)
    })

    it('returns empty items when objectList is undefined', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getGeolocationHistoryPreferencesApi(10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('createGeolocationHistoryPreferencesApi', () => {
    it('posts to /asset/geo/historypreference and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 2, retentionDays: 30 })
      const result = await createGeolocationHistoryPreferencesApi({ retentionDays: 30 })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/geo/historypreference',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 2)
    })
  })

  describe('updateGeolocationHistoryPreferencesApi', () => {
    it('patches /asset/geo/historypreference/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateGeolocationHistoryPreferencesApi({ id: 3, retentionDays: 60 })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/geo/historypreference/3',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 3)
    })
  })

  describe('deleteGeolocationHistoryPreferencesApi', () => {
    it('calls DELETE /asset/geo/historypreference/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteGeolocationHistoryPreferencesApi(9)
      expect(api.delete).toHaveBeenCalledWith(
        '/asset/geo/historypreference/9',
        expect.any(Object)
      )
    })
  })
})
