import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@/data/snmp-property-device', () => ({
  transformSnmpPropertyDevice: vi.fn((d) => ({ ...d, _transformed: true })),
  transformSnmpPropertyDeviceForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import { buildFlatQualificationStructure } from '@/data/qualification'
import { transformSnmpPropertyDevice } from '@/data/snmp-property-device'
import {
  getSnmpPropertyDeviceApi,
  createSnmpPropertyDeviceApi,
  updateSnmpPropertyDeviceApi,
  deleteSnmpPropertyDeviceApi,
} from '../snmp-property-device-api'

describe('snmp-property-device-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSnmpPropertyDeviceApi', () => {
    it('posts to the snmp property device search url', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/snmppropertydevice/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when there are no quals', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({ quals: [] }, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('tolerates an undefined search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi(undefined, 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
    })

    it('builds a flat qualification when quals are present', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({ quals: [{ a: 1 }, { b: 2 }] }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([{ a: 1 }, { b: 2 }])
      expect(api.post.mock.calls[0][1]).toEqual({
        qualDetails: { flat: [{ a: 1 }, { b: 2 }] },
      })
    })

    it('does not mutate the caller quals array', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      const quals = [{ a: 1 }]
      await getSnmpPropertyDeviceApi({ quals }, 10, 0)
      expect(quals).toEqual([{ a: 1 }])
      expect(buildFlatQualificationStructure.mock.calls[0][0]).not.toBe(quals)
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('keeps an explicit limit of 0', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({}, 0, 0)
      expect(api.post.mock.calls[0][2].params.size).toBe(0)
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getSnmpPropertyDeviceApi({}, 10, 0)
      expect(result).toEqual({
        items: [
          { id: 1, _transformed: true },
          { id: 2, _transformed: true },
        ],
        total: 2,
      })
      expect(transformSnmpPropertyDevice).toHaveBeenNthCalledWith(1, { id: 1 }, 0, [
        { id: 1 },
        { id: 2 },
      ])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSnmpPropertyDeviceApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getSnmpPropertyDeviceApi({}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createSnmpPropertyDeviceApi', () => {
    it('posts the server payload with the added message key', async () => {
      api.post.mockResolvedValue({})
      await createSnmpPropertyDeviceApi({ name: 'router' })
      expect(api.post).toHaveBeenCalledWith(
        '/snmppropertydevice',
        { name: 'router', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 3 })
      await expect(createSnmpPropertyDeviceApi({})).resolves.toEqual({
        id: 3,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createSnmpPropertyDeviceApi({})).rejects.toThrow('create failed')
    })
  })

  describe('updateSnmpPropertyDeviceApi', () => {
    it('patches by id with the server payload and updated message key', async () => {
      api.patch.mockResolvedValue({})
      await updateSnmpPropertyDeviceApi({ id: 7, name: 'switch' })
      expect(api.patch).toHaveBeenCalledWith(
        '/snmppropertydevice/7',
        { id: 7, name: 'switch', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 7 })
      await expect(updateSnmpPropertyDeviceApi({ id: 7 })).resolves.toEqual({
        id: 7,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateSnmpPropertyDeviceApi({ id: 7 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteSnmpPropertyDeviceApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteSnmpPropertyDeviceApi(11)
      expect(api.delete).toHaveBeenCalledWith('/snmppropertydevice/11', {
        message: 'deleted_successfully',
      })
    })

    it('resolves with the raw api response and does not transform', async () => {
      api.delete.mockResolvedValue({ ok: true })
      await expect(deleteSnmpPropertyDeviceApi(11)).resolves.toEqual({ ok: true })
      expect(transformSnmpPropertyDevice).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteSnmpPropertyDeviceApi(11)).rejects.toThrow('delete failed')
    })
  })
})
