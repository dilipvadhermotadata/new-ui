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

vi.mock('@data/snmp-property', () => ({
  transformSnmpProperty: vi.fn((d) => d),
  transformSnmpPropertyForServer: vi.fn((d) => d),
}))

// Module config is a local import — mock it
vi.mock('../../api/config', () => ({
  default: {
    name: 'asset-management',
    translationKey: 'asset-management-module',
    routePrefix: 'asset-management',
    routeNamePrefix: 'admin.asset-management',
    directRoutesAvailable: false,
  },
}))

import Api from '@api'
import {
  getSnmpPropertyApi,
  bulkCreateSnmpPropertyApi,
  createSnmpPropertyApi,
  updateSnmpPropertyApi,
  deleteSnmpPropertyApi,
  bulkDeleteSnmpPropertiesApi,
  bulkUpdateSnmpPropertiesApi,
} from '../../api/snmp-properties-api'

import api from '@api'

describe('snmp-properties API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSnmpPropertyApi', () => {
    it('posts to /snmpproperty/:refId/search/byqual and returns items/total', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 3 })
      const result = await getSnmpPropertyApi(10, {}, 20, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/snmpproperty/10/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('items')
      expect(result).toHaveProperty('total', 3)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(10, {}, undefined, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.params.size).toBe(1000)
    })

    it('uses notify: false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(10, {}, 10, 0)
      const [, , config] = api.post.mock.calls[0]
      expect(config.notify).toBe(false)
    })

    it('maps objectList through transformSnmpProperty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getSnmpPropertyApi(10, {}, 10, 0)
      expect(result.items).toHaveLength(2)
    })
  })

  describe('bulkCreateSnmpPropertyApi', () => {
    it('posts to /snmpproperty/:id/bulk/create with mapped array', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const data = [{ name: 'prop1' }, { name: 'prop2' }]
      await bulkCreateSnmpPropertyApi(5, data)
      expect(api.post).toHaveBeenCalledWith(
        '/snmpproperty/5/bulk/create',
        expect.any(Array),
        expect.any(Object)
      )
    })
  })

  describe('createSnmpPropertyApi', () => {
    it('posts to /snmpproperty/:id and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 2, name: 'snmpProp' })
      const result = await createSnmpPropertyApi(5, { name: 'snmpProp' })
      expect(api.post).toHaveBeenCalledWith(
        '/snmpproperty/5',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 2)
    })
  })

  describe('updateSnmpPropertyApi', () => {
    it('patches /snmpproperty/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateSnmpPropertyApi({ id: 3, name: 'updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/snmpproperty/3',
        expect.any(Object),
        expect.any(Object)
      )
      expect(result).toHaveProperty('id', 3)
    })
  })

  describe('deleteSnmpPropertyApi', () => {
    it('calls DELETE /snmpproperty/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteSnmpPropertyApi(9)
      expect(api.delete).toHaveBeenCalledWith('/snmpproperty/9', expect.any(Object))
    })
  })

  describe('bulkDeleteSnmpPropertiesApi', () => {
    it('calls DELETE /snmpproperty/bulk/delete with objectIds', async () => {
      api.delete.mockResolvedValueOnce({})
      await bulkDeleteSnmpPropertiesApi([1, 2, 3])
      expect(api.delete).toHaveBeenCalledWith(
        '/snmpproperty/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2, 3] } })
      )
    })
  })

  describe('bulkUpdateSnmpPropertiesApi', () => {
    it('patches /snmpproperty/bulk/update with provided data', async () => {
      api.patch.mockResolvedValueOnce({})
      const payload = [{ id: 1, order: 2 }]
      await bulkUpdateSnmpPropertiesApi(payload)
      expect(api.patch).toHaveBeenCalledWith(
        '/snmpproperty/bulk/update',
        payload,
        expect.any(Object)
      )
    })

    it('uses notify: true', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkUpdateSnmpPropertiesApi([])
      const [, , options] = api.patch.mock.calls[0]
      expect(options.notify).toBe(true)
    })
  })
})
