import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/geolocation', () => ({
  transformGeolocationPreferences: vi.fn((d) => ({ ...d, _pref: true })),
  transformGeolocationPreferencesForServer: vi.fn((d) => ({ ...d, _prefServer: true })),
  transformGeolocationHistoryPreferences: vi.fn((d) => ({ ...d, _hist: true })),
  transformGeolocationHistoryPreferencesForServer: vi.fn((d) => ({
    ...d,
    _histServer: true,
  })),
}))

import api from '@api'
import { transformGeolocationHistoryPreferences } from '@data/geolocation'
import {
  getGeolocationPreferencesApi,
  updateGeolocationPreferencesApi,
  getGeolocationHistoryPreferencesApi,
  createGeolocationHistoryPreferencesApi,
  updateGeolocationHistoryPreferencesApi,
  deleteGeolocationHistoryPreferencesApi,
} from '../geolocation-api'

describe('geolocation-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getGeolocationPreferencesApi', () => {
    it('gets the geo preference url', async () => {
      api.get.mockResolvedValue({})
      await getGeolocationPreferencesApi()
      expect(api.get).toHaveBeenCalledWith('/asset/geo/preference')
    })

    it('transforms the response', async () => {
      api.get.mockResolvedValue({ enabled: true })
      await expect(getGeolocationPreferencesApi()).resolves.toEqual({
        enabled: true,
        _pref: true,
      })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getGeolocationPreferencesApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('updateGeolocationPreferencesApi', () => {
    it('patches the preference with the server payload and message key', async () => {
      api.patch.mockResolvedValue({})
      await updateGeolocationPreferencesApi({ enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/geo/preference',
        { enabled: false, _prefServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response back to the client shape', async () => {
      api.patch.mockResolvedValue({ enabled: false })
      await expect(updateGeolocationPreferencesApi({})).resolves.toEqual({
        enabled: false,
        _pref: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateGeolocationPreferencesApi({})).rejects.toThrow('update failed')
    })
  })

  describe('getGeolocationHistoryPreferencesApi', () => {
    it('posts to the history preference search url with an empty body', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getGeolocationHistoryPreferencesApi(10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/geo/historypreference/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getGeolocationHistoryPreferencesApi(25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getGeolocationHistoryPreferencesApi(undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the history transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getGeolocationHistoryPreferencesApi(10, 0)
      expect(result).toEqual({ items: [{ id: 1, _hist: true }], total: 3 })
      expect(transformGeolocationHistoryPreferences).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getGeolocationHistoryPreferencesApi(10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getGeolocationHistoryPreferencesApi(10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createGeolocationHistoryPreferencesApi', () => {
    it('posts the server payload with the created message key', async () => {
      api.post.mockResolvedValue({})
      await createGeolocationHistoryPreferencesApi({ days: 30 })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/geo/historypreference',
        { days: 30, _histServer: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createGeolocationHistoryPreferencesApi({})).resolves.toEqual({
        id: 2,
        _hist: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createGeolocationHistoryPreferencesApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateGeolocationHistoryPreferencesApi', () => {
    it('builds the url from data.id, not from the second argument', async () => {
      api.patch.mockResolvedValue({})
      await updateGeolocationHistoryPreferencesApi({ id: 4, days: 60 }, 99)
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/geo/historypreference/4',
        { id: 4, days: 60, _histServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('works without the redundant id argument', async () => {
      api.patch.mockResolvedValue({})
      await updateGeolocationHistoryPreferencesApi({ id: 4 })
      expect(api.patch.mock.calls[0][0]).toBe('/asset/geo/historypreference/4')
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await expect(updateGeolocationHistoryPreferencesApi({ id: 4 })).resolves.toEqual({
        id: 4,
        _hist: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateGeolocationHistoryPreferencesApi({ id: 4 })).rejects.toThrow(
        'update failed'
      )
    })
  })

  describe('deleteGeolocationHistoryPreferencesApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteGeolocationHistoryPreferencesApi(7)
      expect(api.delete).toHaveBeenCalledWith('/asset/geo/historypreference/7', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteGeolocationHistoryPreferencesApi(7)).rejects.toThrow('delete failed')
    })
  })
})
