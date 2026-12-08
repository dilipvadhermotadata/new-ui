import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/print-template', () => ({
  transformPrintTemplate: vi.fn((d) => ({ ...d, _transformed: true })),
  transformPrintTemplateForServer: vi.fn((d) => ({ ...d, _serverTransformed: true })),
}))

vi.mock('@/data/qualification', () => ({
  OperandTypeMap: { variable: 'VariableOperandRest', db: 'DbOperandRest' },
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, src) => ({
    field,
    op,
    val,
    type,
    src,
  })),
}))

import Api from '@/api'
import {
  getPrintTemplatesApi,
  createPrintTemplateApi,
  getPrintTemplateApi,
  deletePrintTemplateApi,
  updatePrintTemplateApi,
  toggleEnableApi,
  getServiceCatalogPrintTemplateApi,
} from '../print-template-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('print-template/print-template-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getPrintTemplatesApi', () => {
    it('POSTs to /{moduleName}/print/template/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', {}, null, 25, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/request/print/template/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends offset and size as query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', {}, null, 50, 10)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.offset).toBe(10)
      expect(opts.params.size).toBe(50)
    })

    it('defaults offset to 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', {})
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.offset).toBe(0)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', {}, null, undefined, 0)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.size).toBe(1000)
    })

    it('does NOT default to 1000 when limit is 0', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', {}, null, 0, 0)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.size).toBe(0)
    })

    it('adds name filter as relational qualification', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', { name: 'test' })
      const body = Api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
    })

    it('transforms each item in objectList', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getPrintTemplatesApi('request', {})
      expect(result.items[0]._transformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('sends sort_by param when sortedColumn is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', {}, null, 10, 0, 'name')
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.sort_by).toBe('name')
    })

    it('spreads additionalParams into query params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', {}, null, 10, 0, null, { serviceCatalogId: 5 })
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.serviceCatalogId).toBe(5)
    })

    it('adds templateVisibility qualification when visibility is in filter', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', { visibility: 'technician' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'templateVisibility',
        'equal',
        'technician',
        'enum',
        'db'
      )
    })

    // Both type filters query the single server column assetCiTypeId.
    describe('type filter', () => {
      const typeQuals = async () => {
        const { buildRelationalQualificationStructure } = await import('@/data/qualification')
        return vi
          .mocked(buildRelationalQualificationStructure)
          .mock.calls.filter((c) => ['assetCiTypeId', 'assetTypeId', 'ciTypeId'].includes(c[0]))
      }

      beforeEach(async () => {
        const { buildRelationalQualificationStructure } = await import('@/data/qualification')
        vi.mocked(buildRelationalQualificationStructure).mockClear()
        Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      })

      it('filters a CI type on assetCiTypeId', async () => {
        await getPrintTemplatesApi('cmdb', { ciTypeId: 7 })
        expect(await typeQuals()).toEqual([['assetCiTypeId', 'equal', 7, 'integer', 'db']])
      })

      it('filters an asset type on assetCiTypeId', async () => {
        await getPrintTemplatesApi('asset_hardware', { assetTypeId: 3 })
        expect(await typeQuals()).toEqual([['assetCiTypeId', 'equal', 3, 'integer', 'db']])
      })

      it('adds a single qualification, preferring the CI type, when both are given', async () => {
        await getPrintTemplatesApi('cmdb', { assetTypeId: 3, ciTypeId: 7 })
        expect(await typeQuals()).toEqual([['assetCiTypeId', 'equal', 7, 'integer', 'db']])
      })

      it('adds no type qualification when neither is in the filter', async () => {
        await getPrintTemplatesApi('cmdb', { name: 'test' })
        expect(await typeQuals()).toHaveLength(0)
      })
    })

    // The search bar sends Asset Type / CI Type as variable params shared with other modules;
    // print templates only have the assetCiTypeId column.
    describe('search bar type criteria', () => {
      const sentQuals = () => Api.post.mock.calls[0][1].qualDetails.flat
      const rightOperand = {
        type: 'ValueOperandRest',
        value: { type: 'ListLongValueRest', value: [9] },
      }
      const variableQual = (value) => ({
        type: 'RelationalQualificationRest',
        leftOperand: { type: 'VariableOperandRest', value },
        operator: 'in',
        rightOperand,
      })

      beforeEach(() => {
        Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      })

      it.each(['ciTypeId', 'assetTypeId'])(
        'rewrites the %s variable to the assetCiTypeId column',
        async (key) => {
          await getPrintTemplatesApi('cmdb', {}, { quals: [variableQual(key)] })
          expect(sentQuals()).toEqual([
            {
              type: 'RelationalQualificationRest',
              leftOperand: { type: 'DbOperandRest', key: 'assetCiTypeId' },
              operator: 'in',
              rightOperand,
            },
          ])
        }
      )

      it('leaves other variable criteria untouched', async () => {
        const locationQual = variableQual('locationId')
        await getPrintTemplatesApi('cmdb', {}, { quals: [locationQual] })
        expect(sentQuals()).toEqual([locationQual])
      })

      it('leaves db criteria untouched', async () => {
        const nameQual = {
          type: 'RelationalQualificationRest',
          leftOperand: { type: 'DbOperandRest', key: 'name' },
          operator: 'contains',
          rightOperand: { type: 'ValueOperandRest', value: 'x' },
        }
        await getPrintTemplatesApi('cmdb', {}, { quals: [nameQual] })
        expect(sentQuals()).toEqual([nameQual])
      })

      it('does not mutate the caller search criteria', async () => {
        const criteria = { quals: [variableQual('ciTypeId')] }
        await getPrintTemplatesApi('cmdb', {}, criteria)
        expect(criteria.quals[0].leftOperand).toEqual({
          type: 'VariableOperandRest',
          value: 'ciTypeId',
        })
      })
    })

    it('does NOT add templateVisibility qualification when visibility is absent from filter', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      vi.mocked(buildRelationalQualificationStructure).mockClear()
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPrintTemplatesApi('request', { name: 'test' })
      const calls = vi.mocked(buildRelationalQualificationStructure).mock.calls
      const visibilityCalls = calls.filter((c) => c[0] === 'templateVisibility')
      expect(visibilityCalls).toHaveLength(0)
    })
  })

  describe('createPrintTemplateApi', () => {
    it('POSTs to /{moduleName}/print/template', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createPrintTemplateApi('request', { name: 'T1' })
      expect(Api.post).toHaveBeenCalledWith(
        '/request/print/template',
        expect.objectContaining({ _serverTransformed: true }),
        expect.any(Object)
      )
    })

    it('applies transformPrintTemplateForServer to the template body', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createPrintTemplateApi('change', { name: 'T2' })
      const body = Api.post.mock.calls[0][1]
      expect(body._serverTransformed).toBe(true)
    })

    it('returns a transformed template', async () => {
      Api.post.mockResolvedValueOnce({ id: 99 })
      const result = await createPrintTemplateApi('request', { name: 'T' })
      expect(result._transformed).toBe(true)
    })

    it('spreads additionalParams into query params', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createPrintTemplateApi('request', { name: 'T' }, { serviceCatalogId: 3 })
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.serviceCatalogId).toBe(3)
    })
  })

  describe('getPrintTemplateApi', () => {
    it('GETs /print/template/{id}', async () => {
      Api.get.mockResolvedValueOnce({ id: 7 })
      await getPrintTemplateApi(7)
      expect(Api.get).toHaveBeenCalledWith('/print/template/7')
    })

    it('returns a transformed template', async () => {
      Api.get.mockResolvedValueOnce({ id: 7 })
      const result = await getPrintTemplateApi(7)
      expect(result._transformed).toBe(true)
    })
  })

  describe('deletePrintTemplateApi', () => {
    it('DELETEs /print/template/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deletePrintTemplateApi(42)
      expect(Api.delete).toHaveBeenCalledWith('/print/template/42', expect.any(Object))
    })
  })

  describe('updatePrintTemplateApi', () => {
    it('PATCHes /print/template/{id}', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updatePrintTemplateApi({ id: 5, name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/print/template/5',
        expect.objectContaining({ _serverTransformed: true }),
        expect.any(Object)
      )
    })

    it('returns a transformed template', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updatePrintTemplateApi({ id: 5 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes /print/template/{id} with the data payload', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3, enabled: false })
      await toggleEnableApi({ id: 3, enabled: false })
      expect(Api.patch).toHaveBeenCalledWith(
        '/print/template/3',
        { id: 3, enabled: false },
        expect.any(Object)
      )
    })

    it('returns a transformed template', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await toggleEnableApi({ id: 3 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('getServiceCatalogPrintTemplateApi', () => {
    it('GETs /download/print/template/{moduleName}/{id}', async () => {
      Api.get.mockResolvedValueOnce({})
      await getServiceCatalogPrintTemplateApi('request', 10)
      expect(Api.get).toHaveBeenCalledWith('/download/print/template/request/10')
    })
  })
})
