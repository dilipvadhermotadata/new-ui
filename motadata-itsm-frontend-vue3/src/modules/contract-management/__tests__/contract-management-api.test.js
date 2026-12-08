import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key, _n) => key),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, src) => ({
    field,
    op,
    val,
    type,
    src,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
}))

vi.mock('@data/contract', () => ({
  transformContractTypeForServer: vi.fn((c) => ({ ...c, _server: true })),
  transformContractTypeForClient: vi.fn((c) => ({ ...c, _client: true })),
}))

import Api from '@api'
import {
  getContractTypesApi,
  createContractTypeApi,
  deleteContractTypeApi,
  updateContractTypeApi,
} from '../contract-management-api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import {
  transformContractTypeForServer,
  transformContractTypeForClient,
} from '@data/contract'

describe('contract-management-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getContractTypesApi', () => {
    it('calls POST to /contracttype/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypesApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/contracttype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses default offset 0 when no offset given', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0 }) })
      )
    })

    it('uses default size 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypesApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('uses provided limit and offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypesApi({}, 25, 50)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 50, size: 25 }) })
      )
    })

    it('includes sort_by in params when sortedColumn is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypesApi({}, 10, 0, 'name')
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ sort_by: 'name' }) })
      )
    })

    it('does NOT include sort_by when sortedColumn is falsy', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypesApi({}, 10, 0, null)
      const params = Api.post.mock.calls[0][2].params
      expect(params).not.toHaveProperty('sort_by')
    })

    it('spreads extra params into request params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getContractTypesApi({}, 10, 0, null, { archived: true })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ archived: true }) })
      )
    })

    describe('filter.name branch', () => {
      it('builds relational qualification by name when filter.name is truthy', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({ name: 'email' }, 10, 0)
        expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
          'name',
          'contains',
          'email',
          'string',
          'db'
        )
        expect(buildFlatQualificationStructure).toHaveBeenCalled()
      })

      it('sends qualDetails in body when filter.name is set', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({ name: 'vpn' }, 10, 0)
        const body = Api.post.mock.calls[0][1]
        expect(body).toHaveProperty('qualDetails')
      })
    })

    describe('filter.ids branch', () => {
      it('builds relational qualification by id when filter.ids is provided', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({ ids: [1, 2, 3] }, 10, 0)
        expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
          'id',
          'in',
          [1, 2, 3],
          'long',
          'db'
        )
        expect(buildFlatQualificationStructure).toHaveBeenCalled()
      })

      it('sends qualDetails in body when filter.ids is set', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({ ids: [5] }, 10, 0)
        const body = Api.post.mock.calls[0][1]
        expect(body).toHaveProperty('qualDetails')
      })

      it('prefers filter.name over filter.ids when both are provided', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({ name: 'test', ids: [1, 2] }, 10, 0)
        expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
          'name',
          'contains',
          'test',
          'string',
          'db'
        )
      })
    })

    describe('no filter branch', () => {
      it('sends qualDetails:undefined when filter is empty object', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({}, 10, 0)
        const body = Api.post.mock.calls[0][1]
        expect(body.qualDetails).toBeUndefined()
      })

      it('does not call buildRelationalQualificationStructure when no filter', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({})
        expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
      })
    })

    describe('response transform', () => {
      it('maps objectList items through transformContractTypeForClient', async () => {
        Api.post.mockResolvedValueOnce({
          objectList: [{ id: 1, name: 'Annual' }],
          totalCount: 1,
        })
        await getContractTypesApi({})
        expect(transformContractTypeForClient).toHaveBeenCalledWith(
          { id: 1, name: 'Annual' },
          expect.any(Number),
          expect.any(Array)
        )
      })

      it('returns items array and total', async () => {
        Api.post.mockResolvedValueOnce({
          objectList: [{ id: 1, name: 'Monthly' }],
          totalCount: 5,
        })
        const result = await getContractTypesApi({})
        expect(result.items).toHaveLength(1)
        expect(result.total).toBe(5)
      })

      it('returns empty items when objectList is missing', async () => {
        Api.post.mockResolvedValueOnce({})
        const result = await getContractTypesApi({})
        expect(result.items).toEqual([])
      })

      it('includes error notification option', async () => {
        Api.post.mockResolvedValueOnce({ objectList: [] })
        await getContractTypesApi({})
        expect(Api.post).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(Object),
          expect.objectContaining({ notification: expect.any(Object) })
        )
      })
    })
  })

  describe('createContractTypeApi', () => {
    it('calls POST to /contracttype', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'Annual' })
      await createContractTypeApi({ name: 'Annual', description: 'Desc' })
      expect(Api.post).toHaveBeenCalledWith(
        '/contracttype',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms payload via transformContractTypeForServer', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'Annual' })
      await createContractTypeApi({ name: 'Annual', description: 'Desc' })
      expect(transformContractTypeForServer).toHaveBeenCalledWith({ name: 'Annual', description: 'Desc' })
    })

    it('transforms response via transformContractTypeForClient', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'Annual' })
      await createContractTypeApi({ name: 'Annual', description: 'Desc' })
      expect(transformContractTypeForClient).toHaveBeenCalled()
    })

    it('includes success message in request options', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'Annual' })
      await createContractTypeApi({ name: 'Annual' })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('deleteContractTypeApi', () => {
    it('calls DELETE to /contracttype/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteContractTypeApi(7)
      expect(Api.delete).toHaveBeenCalledWith('/contracttype/7', expect.any(Object))
    })

    it('includes success message in request options', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteContractTypeApi(1)
      expect(Api.delete).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('updateContractTypeApi', () => {
    it('calls PATCH to /contracttype/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3, name: 'Updated' })
      await updateContractTypeApi({ id: 3, name: 'Updated', description: 'D' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/contracttype/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms payload via transformContractTypeForServer', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3, name: 'Updated' })
      await updateContractTypeApi({ id: 3, name: 'Updated', description: 'D' })
      expect(transformContractTypeForServer).toHaveBeenCalledWith({ id: 3, name: 'Updated', description: 'D' })
    })

    it('transforms response via transformContractTypeForClient', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3, name: 'Updated' })
      await updateContractTypeApi({ id: 3, name: 'Updated' })
      expect(transformContractTypeForClient).toHaveBeenCalled()
    })

    it('includes success message in request options', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updateContractTypeApi({ id: 3, name: 'x', description: '' })
      expect(Api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})
