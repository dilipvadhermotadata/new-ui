import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@data/usb-configuration', () => ({
  transformUsbConfiguration: vi.fn((d) => ({ ...d, _transformed: true })),
  transformUsbConfigurationForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformUsbConfiguration } from '@data/usb-configuration'
import {
  getUsbConfigurationSupportedDataApi,
  getUsbConfigurationApi,
  deleteUsbConfigurationApi,
  createUsbConfigurationApi,
  updateUsbConfigurationApi,
} from '../usb-configuration-api'

describe('usb-configuration-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getUsbConfigurationSupportedDataApi', () => {
    it('gets the supported data url', async () => {
      api.get.mockResolvedValue({})
      await getUsbConfigurationSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith('/asset/configuration/usbconfiguration/supporteddata')
    })

    it('returns the raw response', async () => {
      api.get.mockResolvedValue({ devices: [] })
      await expect(getUsbConfigurationSupportedDataApi()).resolves.toEqual({ devices: [] })
    })

    it('propagates a rejection', async () => {
      api.get.mockRejectedValue(new Error('fetch failed'))
      await expect(getUsbConfigurationSupportedDataApi()).rejects.toThrow('fetch failed')
    })
  })

  describe('getUsbConfigurationApi', () => {
    it('posts to the usb configuration search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({}, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/asset/configuration/usbconfiguration/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when there is nothing to qualify', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({}, {}, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('tolerates an undefined search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({}, undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
    })

    it('uses the search criteria quals alone when no filters are set', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({}, { quals: [{ a: 1 }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ a: 1 }])
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({ name: 'usb' }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'usb',
        'string',
        'db'
      )
    })

    it('builds a not_in qualification for excludedIds', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({ excludedIds: [1, 2] }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [1, 2],
        'long',
        'db'
      )
    })

    it('builds an in qualification for ids', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({ ids: [3] }, {}, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [3],
        'long',
        'db'
      )
    })

    it('appends filter qualifications after the search criteria quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({ name: 'usb' }, { quals: [{ a: 1 }] }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals).toHaveLength(2)
      expect(quals[0]).toEqual({ a: 1 })
      expect(quals[1].field).toBe('name')
    })

    it('combines all three filters in declaration order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({ name: 'a', excludedIds: [1], ids: [2] }, {}, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => `${q.field}:${q.op}`)).toEqual([
        'name:contains',
        'id:not_in',
        'id:in',
      ])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({}, {}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getUsbConfigurationApi({}, {}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getUsbConfigurationApi({}, {}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 3 })
      expect(transformUsbConfiguration).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getUsbConfigurationApi({}, {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getUsbConfigurationApi({}, {}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('deleteUsbConfigurationApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteUsbConfigurationApi(4)
      expect(api.delete).toHaveBeenCalledWith('/asset/configuration/usbconfiguration/4', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteUsbConfigurationApi(4)).rejects.toThrow('delete failed')
    })
  })

  describe('createUsbConfigurationApi', () => {
    it('posts the server payload with the created message key', async () => {
      api.post.mockResolvedValue({})
      await createUsbConfigurationApi({ name: 'policy' })
      expect(api.post).toHaveBeenCalledWith(
        '/asset/configuration/usbconfiguration',
        { name: 'policy', _server: true },
        { message: 'created_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createUsbConfigurationApi({})).resolves.toEqual({
        id: 2,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createUsbConfigurationApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateUsbConfigurationApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateUsbConfigurationApi({ id: 5, name: 'policy' })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/configuration/usbconfiguration/5',
        { id: 5, name: 'policy', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 5 })
      await expect(updateUsbConfigurationApi({ id: 5 })).resolves.toEqual({
        id: 5,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateUsbConfigurationApi({ id: 5 })).rejects.toThrow('update failed')
    })
  })
})
