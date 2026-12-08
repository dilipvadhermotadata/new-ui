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
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))
vi.mock('@/data/snmp-property', () => ({
  transformSnmpProperty: vi.fn((d) => ({ ...d, _transformed: true })),
  transformSnmpPropertyForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformSnmpProperty, transformSnmpPropertyForServer } from '@/data/snmp-property'
import {
  getSnmpPropertyApi,
  bulkCreateSnmpPropertyApi,
  createSnmpPropertyApi,
  updateSnmpPropertyApi,
  deleteSnmpPropertyApi,
  bulkDeleteSnmpPropertiesApi,
  bulkUpdateSnmpPropertiesApi,
} from '../snmp-properties-api'

describe('snmp-properties-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSnmpPropertyApi', () => {
    it('builds the search url from the ref id', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, {}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/snmpproperty/4/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always sends a qualification structure, empty when unfiltered', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, {}, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([])
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: { flat: [] } })
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, { name: 'oid' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'oid',
        'string',
        'db'
      )
    })

    it('builds a contains qualification for tableName', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, { tableName: 'ifTable' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'tableName',
        'contains',
        'ifTable',
        'string',
        'db'
      )
    })

    it('maps the parentId filter onto the refId field', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, { parentId: 9 }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'refId',
        'equal',
        9,
        'long',
        'db'
      )
    })

    it('maps the type filter onto the fieldType field', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, { type: 'STRING' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'fieldType',
        'equal',
        'STRING',
        'enum',
        'db'
      )
    })

    it('combines every filter in declaration order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, { name: 'a', tableName: 'b', parentId: 1, type: 'STRING' }, 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'tableName', 'refId', 'fieldType'])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, {}, 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getSnmpPropertyApi(4, {}, undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getSnmpPropertyApi(4, {}, 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 2 })
      expect(transformSnmpProperty).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getSnmpPropertyApi(4, {}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getSnmpPropertyApi(4, {}, 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('bulkCreateSnmpPropertyApi', () => {
    it('posts an array of server-transformed properties to the bulk create url', async () => {
      api.post.mockResolvedValue({})
      await bulkCreateSnmpPropertyApi(5, [{ name: 'a' }, { name: 'b' }])
      expect(api.post).toHaveBeenCalledWith(
        '/snmpproperty/5/bulk/create',
        [
          { name: 'a', _server: true },
          { name: 'b', _server: true },
        ],
        { message: 'added_successfully' }
      )
    })

    it('passes the map index and array to the server transform', async () => {
      api.post.mockResolvedValue({})
      await bulkCreateSnmpPropertyApi(5, [{ name: 'a' }])
      expect(transformSnmpPropertyForServer).toHaveBeenCalledWith({ name: 'a' }, 0, [{ name: 'a' }])
    })

    it('transforms the response as a single property', async () => {
      api.post.mockResolvedValue({ id: 1 })
      await expect(bulkCreateSnmpPropertyApi(5, [])).resolves.toEqual({
        id: 1,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('bulk create failed'))
      await expect(bulkCreateSnmpPropertyApi(5, [])).rejects.toThrow('bulk create failed')
    })
  })

  describe('createSnmpPropertyApi', () => {
    it('posts the server payload to the id scoped url', async () => {
      api.post.mockResolvedValue({})
      await createSnmpPropertyApi(6, { name: 'oid' })
      expect(api.post).toHaveBeenCalledWith(
        '/snmpproperty/6',
        { name: 'oid', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 2 })
      await expect(createSnmpPropertyApi(6, {})).resolves.toEqual({
        id: 2,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createSnmpPropertyApi(6, {})).rejects.toThrow('create failed')
    })
  })

  describe('updateSnmpPropertyApi', () => {
    it('patches by id with the server payload', async () => {
      api.patch.mockResolvedValue({})
      await updateSnmpPropertyApi({ id: 7, name: 'oid' })
      expect(api.patch).toHaveBeenCalledWith(
        '/snmpproperty/7',
        { id: 7, name: 'oid', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 7 })
      await expect(updateSnmpPropertyApi({ id: 7 })).resolves.toEqual({
        id: 7,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateSnmpPropertyApi({ id: 7 })).rejects.toThrow('update failed')
    })
  })

  describe('deleteSnmpPropertyApi', () => {
    it('deletes by id with the deleted message key', async () => {
      api.delete.mockResolvedValue({})
      await deleteSnmpPropertyApi(8)
      expect(api.delete).toHaveBeenCalledWith('/snmpproperty/8', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteSnmpPropertyApi(8)).rejects.toThrow('delete failed')
    })
  })

  describe('bulkDeleteSnmpPropertiesApi', () => {
    it('sends the ids under data.objectIds with an archived message key', async () => {
      api.delete.mockResolvedValue({})
      await bulkDeleteSnmpPropertiesApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith('/snmpproperty/bulk/delete', {
        data: { objectIds: [1, 2] },
        message: 'archived_successfully',
      })
    })

    it('handles an empty id list', async () => {
      api.delete.mockResolvedValue({})
      await bulkDeleteSnmpPropertiesApi([])
      expect(api.delete.mock.calls[0][1].data).toEqual({ objectIds: [] })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('bulk delete failed'))
      await expect(bulkDeleteSnmpPropertiesApi([1])).rejects.toThrow('bulk delete failed')
    })
  })

  describe('bulkUpdateSnmpPropertiesApi', () => {
    it('patches the raw data with notifications enabled', async () => {
      api.patch.mockResolvedValue({})
      await bulkUpdateSnmpPropertiesApi({ 1: { objOrder: 1 } })
      expect(api.patch).toHaveBeenCalledWith(
        '/snmpproperty/bulk/update',
        { 1: { objOrder: 1 } },
        { notify: true, message: 'updated_successfully' }
      )
    })

    it('does not transform the payload or the response', async () => {
      api.patch.mockResolvedValue({ ok: true })
      await expect(bulkUpdateSnmpPropertiesApi({})).resolves.toEqual({ ok: true })
      expect(transformSnmpPropertyForServer).not.toHaveBeenCalled()
      expect(transformSnmpProperty).not.toHaveBeenCalled()
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('bulk update failed'))
      await expect(bulkUpdateSnmpPropertiesApi({})).rejects.toThrow('bulk update failed')
    })
  })
})
