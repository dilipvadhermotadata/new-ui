import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildRelationalQualificationStructure: vi.fn((f, op, v, t, c) => ({ field: f, op, value: v, type: t, context: c })),
}))
vi.mock('@/data/qr-code-label-template.js', () => ({
  transformQRCodeLabelTemplate: vi.fn((d) => ({ id: d.id, name: d.name, transformed: true })),
  transformQRCodeLabelTemplateForServer: vi.fn((d) => ({ ...d, server: true })),
}))

import api from '@api'
import {
  getQRCodeLabelTemplatesApi,
  createQRCodeLabelTemplateApi,
  updateQRCodeLabelTemplateApi,
  deleteQRCodeLabelTemplateApi,
} from '../../api/qr-code-label-template.api.js'

describe('qr-code-label-template-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getQRCodeLabelTemplatesApi', () => {
    it('posts to {moduleName}/qrcode/template/search/byqual without qualifications when filter empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'A' }], totalCount: 1 })
      const result = await getQRCodeLabelTemplatesApi({}, 'asset', 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'asset/qrcode/template/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toEqual({ id: 1, name: 'A', transformed: true })
      expect(result.total).toBe(1)
    })

    it('builds qualifications when filter.name is set', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({ name: 'foo' }, 'asset', 10, 0)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeDefined()
      expect(callArgs[1].qualDetails.flat).toBeDefined()
    })

    it('builds qualifications when filter.enabled is set', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({ enabled: true }, 'cmdb', 5, 5)
      const callArgs = api.post.mock.calls[0]
      expect(callArgs[1].qualDetails).toBeDefined()
      expect(callArgs[2].params).toEqual({ offset: 5, size: 5 })
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({}, 'asset', undefined, 0)
      expect(api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('defaults offset to 0 when offset falsy', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getQRCodeLabelTemplatesApi({}, 'asset', 10, undefined)
      expect(api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('returns empty items array when objectList is undefined', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getQRCodeLabelTemplatesApi({}, 'asset', 10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('createQRCodeLabelTemplateApi', () => {
    it('posts to {moduleName}/qrcode/template with transformed body and success message', async () => {
      api.post.mockResolvedValueOnce({ id: 5, name: 'New' })
      const result = await createQRCodeLabelTemplateApi('asset', { name: 'New' })
      expect(api.post).toHaveBeenCalledWith(
        'asset/qrcode/template',
        { name: 'New', server: true },
        expect.objectContaining({ message: 'added_successfully' })
      )
      expect(result).toEqual({ id: 5, name: 'New', transformed: true })
    })
  })

  describe('updateQRCodeLabelTemplateApi', () => {
    it('patches {moduleName}/qrcode/template/{id} with transformed body and success message', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated' })
      const result = await updateQRCodeLabelTemplateApi('asset', { id: 5, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'asset/qrcode/template/5',
        { id: 5, name: 'Updated', server: true },
        expect.objectContaining({ message: 'updated_successfully' })
      )
      expect(result).toEqual({ id: 5, name: 'Updated', transformed: true })
    })
  })

  describe('deleteQRCodeLabelTemplateApi', () => {
    it('deletes {moduleName}/qrcode/template/{id} with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteQRCodeLabelTemplateApi('cmdb', 99)
      expect(api.delete).toHaveBeenCalledWith(
        'cmdb/qrcode/template/99',
        expect.objectContaining({ message: 'deleted_successfully' })
      )
    })
  })
})
