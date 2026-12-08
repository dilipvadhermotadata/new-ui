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

vi.mock('@data/snmp-property-device', () => ({
  transformSnmpPropertyDevice: vi.fn((d) => d),
  transformSnmpPropertyDeviceForServer: vi.fn((d) => d),
}))

import Api from '@api'
import {
  getSnmpPropertyDeviceApi,
  createSnmpPropertyDeviceApi,
  updateSnmpPropertyDeviceApi,
  deleteSnmpPropertyDeviceApi,
} from '../../api/snmp-property-device-api'

import api from '@api'

describe('snmp-property-device API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSnmpPropertyDeviceApi', () => {
    it('posts to /snmppropertydevice/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getSnmpPropertyDeviceApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/snmppropertydevice/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 5)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('omits qualDetails when no quals provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({}, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeUndefined()
    })

    it('passes qualDetails when quals are provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const searchCriteria = { quals: [{ field: 'name', op: 'contains', value: 'test' }] }
      await getSnmpPropertyDeviceApi(searchCriteria, 10, 0)
      const [, body] = api.post.mock.calls[0]
      expect(body.qualDetails).toBeDefined()
    })

    it('uses notify: false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSnmpPropertyDeviceApi({}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })

    it('maps objectList through transformSnmpPropertyDevice', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getSnmpPropertyDeviceApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
    })
  })

  describe('createSnmpPropertyDeviceApi', () => {
    it('posts to /snmppropertydevice and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 10, name: 'Device1' })
      const result = await createSnmpPropertyDeviceApi({ name: 'Device1' })
      expect(api.post).toHaveBeenCalledWith(
        '/snmppropertydevice',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 10)
    })

    it('includes message option', async () => {
      api.post.mockResolvedValueOnce({ id: 10 })
      await createSnmpPropertyDeviceApi({ name: 'Device1' })
      const [, , options] = api.post.mock.calls[0]
      expect(options).toHaveProperty('message')
    })
  })

  describe('updateSnmpPropertyDeviceApi', () => {
    it('patches /snmppropertydevice/:id and transforms response', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateSnmpPropertyDeviceApi({ id: 5, name: 'Updated Device' })
      expect(api.patch).toHaveBeenCalledWith(
        '/snmppropertydevice/5',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 5)
    })
  })

  describe('deleteSnmpPropertyDeviceApi', () => {
    it('calls DELETE /snmppropertydevice/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSnmpPropertyDeviceApi(7)
      expect(api.delete).toHaveBeenCalledWith('/snmppropertydevice/7', expect.any(Object))
    })

    it('includes message option', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSnmpPropertyDeviceApi(7)
      const [, options] = api.delete.mock.calls[0]
      expect(options).toHaveProperty('message')
    })
  })
})
