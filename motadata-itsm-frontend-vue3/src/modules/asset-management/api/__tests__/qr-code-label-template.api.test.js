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
vi.mock('@/data/qr-code-label-template.js', () => ({
  transformQRCodeLabelTemplate: vi.fn((d) => ({ ...d, _transformed: true })),
  transformQRCodeLabelTemplateForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

import api from '@api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformQRCodeLabelTemplate } from '@/data/qr-code-label-template.js'
import {
  getQRCodeLabelTemplatesApi,
  createQRCodeLabelTemplateApi,
  updateQRCodeLabelTemplateApi,
  deleteQRCodeLabelTemplateApi,
} from '../qr-code-label-template.api'

describe('qr-code-label-template.api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getQRCodeLabelTemplatesApi', () => {
    it('builds the url from the module name (no leading slash)', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({}, 'asset', 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'asset/qrcode/template/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('leaves qualDetails undefined when no filter is active', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({}, 'asset', 10, 0)
      expect(api.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds a contains qualification for name', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({ name: 'label' }, 'asset', 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'label',
        'string',
        'db'
      )
    })

    it('builds an enabled qualification carrying the filter value', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({ enabled: true }, 'asset', 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'enabled',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('combines both filters in order', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({ name: 'a', enabled: true }, 'asset', 10, 0)
      const quals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(quals.map((q) => q.field)).toEqual(['name', 'enabled'])
    })

    it('passes offset and size params and disables notifications', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({}, 'asset', 25, 50)
      expect(api.post.mock.calls[0][2]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({}, 'asset', undefined, undefined)
      expect(api.post.mock.calls[0][2].params).toEqual({ offset: 0, size: 1000 })
    })

    it('maps items through the transform and returns the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 2 })
      const result = await getQRCodeLabelTemplatesApi({}, 'asset', 10, 0)
      expect(result).toEqual({ items: [{ id: 1, _transformed: true }], total: 2 })
      expect(transformQRCodeLabelTemplate).toHaveBeenCalledWith({ id: 1 }, 0, [{ id: 1 }])
    })

    it('returns an empty list when objectList is missing', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })
      const result = await getQRCodeLabelTemplatesApi({}, 'asset', 10, 0)
      expect(result.items).toEqual([])
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('search failed'))
      await expect(getQRCodeLabelTemplatesApi({}, 'asset', 10, 0)).rejects.toThrow('search failed')
    })
  })

  describe('createQRCodeLabelTemplateApi', () => {
    it('posts the server payload to the module scoped url', async () => {
      api.post.mockResolvedValue({})
      await createQRCodeLabelTemplateApi('asset', { name: 'label' })
      expect(api.post).toHaveBeenCalledWith(
        'asset/qrcode/template',
        { name: 'label', _server: true },
        { message: 'added_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.post.mockResolvedValue({ id: 3 })
      await expect(createQRCodeLabelTemplateApi('asset', {})).resolves.toEqual({
        id: 3,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.post.mockRejectedValue(new Error('create failed'))
      await expect(createQRCodeLabelTemplateApi('asset', {})).rejects.toThrow('create failed')
    })
  })

  describe('updateQRCodeLabelTemplateApi', () => {
    it('patches by id on the module scoped url', async () => {
      api.patch.mockResolvedValue({})
      await updateQRCodeLabelTemplateApi('asset', { id: 6, name: 'label' })
      expect(api.patch).toHaveBeenCalledWith(
        'asset/qrcode/template/6',
        { id: 6, name: 'label', _server: true },
        { message: 'updated_successfully' }
      )
    })

    it('transforms the response', async () => {
      api.patch.mockResolvedValue({ id: 6 })
      await expect(updateQRCodeLabelTemplateApi('asset', { id: 6 })).resolves.toEqual({
        id: 6,
        _transformed: true,
      })
    })

    it('propagates a rejection', async () => {
      api.patch.mockRejectedValue(new Error('update failed'))
      await expect(updateQRCodeLabelTemplateApi('asset', { id: 6 })).rejects.toThrow(
        'update failed'
      )
    })
  })

  describe('deleteQRCodeLabelTemplateApi', () => {
    it('deletes by id on the module scoped url', async () => {
      api.delete.mockResolvedValue({})
      await deleteQRCodeLabelTemplateApi('asset', 8)
      expect(api.delete).toHaveBeenCalledWith('asset/qrcode/template/8', {
        message: 'deleted_successfully',
      })
    })

    it('propagates a rejection', async () => {
      api.delete.mockRejectedValue(new Error('delete failed'))
      await expect(deleteQRCodeLabelTemplateApi('asset', 8)).rejects.toThrow('delete failed')
    })
  })
})
