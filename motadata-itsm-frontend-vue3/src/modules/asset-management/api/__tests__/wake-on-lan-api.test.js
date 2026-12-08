import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/wake-on-lan', () => ({
  transformWOLSettings: vi.fn((d) => ({ ...d, _settings: true })),
  transformWOLSettingsForServer: vi.fn((d) => ({ ...d, _settingsServer: true })),
  transformWOLSchedulerForList: vi.fn((d) => ({ ...d, _schedulerList: true })),
  transformWOLSchedulerForServer: vi.fn((d) => ({ ...d, _schedulerServer: true })),
  transformWOLScheduler: vi.fn((d) => ({ ...d, _scheduler: true })),
  transformComputerForList: vi.fn((d) => ({ ...d, _computer: true })),
}))

import api from '@api'
import { transformWOLSchedulerForList, transformComputerForList } from '@data/wake-on-lan'
import {
  getWOLSettingsApi,
  updateWOLSettingsApi,
  getWOLSchedulersApi,
  updateWOLSchedulerApi,
  createWOLSchedulerApi,
  getWOLSchedulerApi,
  deleteWOLSchedulerApi,
  toggleEnableApi,
  getComputersApi,
} from '../wake-on-lan-api'

describe('wake-on-lan-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getWOLSettingsApi', () => {
    it('gets the wol setting url', async () => {
      api.get.mockResolvedValue({})
      await getWOLSettingsApi()
      expect(api.get).toHaveBeenCalledWith('/asset/wolsetting')
    })

    it('transforms the response with the settings transform', async () => {
      api.get.mockResolvedValue({ enabled: true })
      await expect(getWOLSettingsApi()).resolves.toEqual({ enabled: true, _settings: true })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getWOLSettingsApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('updateWOLSettingsApi', () => {
    it('patches the settings with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateWOLSettingsApi({ enabled: false })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/wolsetting',
        { enabled: false, _settingsServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response back to the client shape', async () => {
      api.patch.mockResolvedValue({ enabled: false })
      await expect(updateWOLSettingsApi({})).resolves.toEqual({
        enabled: false,
        _settings: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateWOLSettingsApi({})).rejects.toThrow('update failed')
    })
  })

  describe('getWOLSchedulersApi', () => {
    it('posts to the scheduler search url with an empty body', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWOLSchedulersApi(10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/wakeOnLanSchedule/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWOLSchedulersApi(25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getWOLSchedulersApi(undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the list transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 4 })
      const result = await getWOLSchedulersApi(10, 0)
      expect(result).toEqual({ items: [{ id: 1, _schedulerList: true }], total: 4 })
      expect(transformWOLSchedulerForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getWOLSchedulersApi(10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getWOLSchedulersApi(10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('updateWOLSchedulerApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateWOLSchedulerApi({ id: 3, name: 'nightly' })
      expect(api.patch).toHaveBeenCalledWith(
        '/wakeOnLanSchedule/3',
        { id: 3, name: 'nightly', _schedulerServer: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response with the list transform, not the detail one', async () => {
      api.patch.mockResolvedValue({ id: 3 })
      await expect(updateWOLSchedulerApi({ id: 3 })).resolves.toEqual({
        id: 3,
        _schedulerList: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateWOLSchedulerApi({ id: 3 })).rejects.toThrow('update failed')
    })
  })

  describe('createWOLSchedulerApi', () => {
    it('posts the server payload to the scheduler url', async () => {
      api.post.mockResolvedValue({})
      await createWOLSchedulerApi({ name: 'nightly' })
      expect(api.post).toHaveBeenCalledWith(
        '/wakeOnLanSchedule',
        { name: 'nightly', _schedulerServer: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response with the list transform', async () => {
      api.post.mockResolvedValue({ id: 5 })
      await expect(createWOLSchedulerApi({})).resolves.toEqual({
        id: 5,
        _schedulerList: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createWOLSchedulerApi({})).rejects.toThrow('create failed')
    })
  })

  describe('getWOLSchedulerApi', () => {
    it('gets a single scheduler by id', async () => {
      api.get.mockResolvedValue({})
      await getWOLSchedulerApi(7)
      expect(api.get).toHaveBeenCalledWith('/wakeOnLanSchedule/7')
    })

    it('transforms the response with the detail transform', async () => {
      api.get.mockResolvedValue({ id: 7 })
      await expect(getWOLSchedulerApi(7)).resolves.toEqual({ id: 7, _scheduler: true })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('not found'))
      await expect(getWOLSchedulerApi(7)).rejects.toThrow('not found')
    })
  })

  describe('deleteWOLSchedulerApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteWOLSchedulerApi(9)
      expect(api.delete).toHaveBeenCalledWith('/wakeOnLanSchedule/9', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteWOLSchedulerApi(9)).rejects.toThrow('delete failed')
    })
  })

  describe('toggleEnableApi', () => {
    it('patches by id with the raw data, without a server transform', async () => {
      api.patch.mockResolvedValue({})
      await toggleEnableApi(4, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/wakeOnLanSchedule/4',
        { disabled: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response with the list transform', async () => {
      api.patch.mockResolvedValue({ id: 4 })
      await expect(toggleEnableApi(4, {})).resolves.toEqual({
        id: 4,
        _schedulerList: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('toggle failed'))
      await expect(toggleEnableApi(4, {})).rejects.toThrow('toggle failed')
    })
  })

  describe('getComputersApi', () => {
    it('posts to the scheduler computer search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi(undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/wakeOnLanSchedule/computer/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('includes qualDetails when qualifications are given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi({ some: 'qual' }, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { some: 'qual' } })
    })

    it('sends an empty body when qualifications are absent', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi(undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({})
    })

    it('passes offset and size params', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi(undefined, 25, 50)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 50, size: 25 })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi(undefined, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('adds sort_by only when a sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi(undefined, 10, 0, 'name')
      expect(api.post.mock.calls[0][2].params.sort_by).toBe('name')
    })

    it('omits sort_by when no sorted column is given', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi(undefined, 10, 0)
      expect(api.post.mock.calls[0][2].params).not.toHaveProperty('sort_by')
    })

    it('sends the error notification message key', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getComputersApi(undefined, 10, 0)
      expect(api.post.mock.calls[0][2].notification).toEqual({
        error: { message: 'error' },
      })
    })

    it('maps items through the computer transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getComputersApi(undefined, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _computer: true }], total: 2 })
      expect(transformComputerForList).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getComputersApi(undefined, 10, 0)
      expect(result.items).toEqual([])
      expect(transformComputerForList).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getComputersApi(undefined, 10, 0)).rejects.toThrow('search failed')
    })
  })
})
