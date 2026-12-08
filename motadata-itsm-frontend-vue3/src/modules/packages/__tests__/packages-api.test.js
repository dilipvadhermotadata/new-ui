import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ _flat: true, quals })),
}))

vi.mock('@data/packages.js', () => ({
  transformPackages: vi.fn((d) => ({ ...d, _transformed: true })),
  transformPackagesForServer: vi.fn((d) => ({ ...d, _serverTransformed: true })),
}))

import {
  packagesSearchByApi,
  getPackagesApi,
  createPackagesApi,
  updatePackagesApi,
  deletePackagesApi,
} from '../packages-api'

import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformPackages, transformPackagesForServer } from '@data/packages.js'

describe('packages-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('packagesSearchByApi', () => {
    it('calls POST /deployment/packages/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/deployment/packages/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('omits qualDetails when no filter fields present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/deployment/packages/search/byqual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })

    it('builds qualification when displayName provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({ displayName: 'foo' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'displayName',
        'contains',
        'foo',
        'string',
        'db'
      )
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
    })

    it('builds qualification when selectedName has values', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({ selectedName: ['a', 'b'] }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'displayName',
        'in',
        ['a', 'b'],
        'string',
        'db'
      )
    })

    it('skips qualification when selectedName is empty array', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({ selectedName: [] }, 10, 0)
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds qualification when ids provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({ ids: [1, 2] }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [1, 2],
        'long',
        'db'
      )
    })

    it('builds qualification when excludedIds provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({ excludedIds: [3] }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [3],
        'long',
        'db'
      )
    })

    it('defaults offset to 0 when falsy', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({}, 10)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0 }),
        })
      )
    })

    it('defaults size to 1000 when limit undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({}, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })

    it('passes provided limit as size', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({}, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 25, offset: 50 }),
        })
      )
    })

    it('merges additionalParams into query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({}, 10, 0, { archived: true })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })

    it('sets notify=false on the request', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await packagesSearchByApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })

    it('maps objectList through transformPackages and returns {items, total}', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await packagesSearchByApi({}, 10, 0)
      expect(transformPackages).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]._transformed).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns empty items when objectList is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: undefined, totalCount: 0 })
      const result = await packagesSearchByApi({}, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getPackagesApi', () => {
    it('calls GET /deployment/packages/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 7 })
      await getPackagesApi(7)
      expect(api.get).toHaveBeenCalledWith('/deployment/packages/7')
    })

    it('transforms response with transformPackages', async () => {
      api.get.mockResolvedValueOnce({ id: 7, name: 'p' })
      const result = await getPackagesApi(7)
      expect(transformPackages).toHaveBeenCalledWith({ id: 7, name: 'p' })
      expect(result._transformed).toBe(true)
    })
  })

  describe('createPackagesApi', () => {
    it('calls POST /deployment/packages with transformed body', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createPackagesApi({ displayName: 'New' })
      expect(transformPackagesForServer).toHaveBeenCalledWith({ displayName: 'New' })
      expect(api.post).toHaveBeenCalledWith(
        '/deployment/packages',
        expect.objectContaining({ _serverTransformed: true }),
        expect.any(Object)
      )
    })

    it('passes a success message in the request options', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createPackagesApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/deployment/packages',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response with transformPackages', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createPackagesApi({})
      expect(result._transformed).toBe(true)
    })
  })

  describe('updatePackagesApi', () => {
    it('calls PATCH /deployment/packages/:id with transformed body', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      await updatePackagesApi({ id: 5, displayName: 'Edit' })
      expect(transformPackagesForServer).toHaveBeenCalledWith({ id: 5, displayName: 'Edit' })
      expect(api.patch).toHaveBeenCalledWith(
        '/deployment/packages/5',
        expect.objectContaining({ _serverTransformed: true }),
        expect.any(Object)
      )
    })

    it('passes a success message in the request options', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      await updatePackagesApi({ id: 5 })
      expect(api.patch).toHaveBeenCalledWith(
        '/deployment/packages/5',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response with transformPackages', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updatePackagesApi({ id: 5 })
      expect(result._transformed).toBe(true)
    })
  })

  describe('deletePackagesApi', () => {
    it('calls DELETE /deployment/packages/:id with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deletePackagesApi(9)
      expect(api.delete).toHaveBeenCalledWith(
        '/deployment/packages/9',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})
