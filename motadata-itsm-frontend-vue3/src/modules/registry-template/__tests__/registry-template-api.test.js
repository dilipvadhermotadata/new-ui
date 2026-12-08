/**
 * Test type: Unit
 * Covers: every export of registry-template-api.js — HTTP method/URL/payload/response transform.
 * `buildQualifications` is exercised via registryTemplateSearchByApi with each filter branch.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) => `${key}:${JSON.stringify(args)}`),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildNameFilterQuery: vi.fn((value, op) => ({ kind: 'name', value, op: op || 'eq' })),
  buildRelationalQualificationStructure: vi.fn((field, op, values, type, source) => ({
    kind: 'rel',
    field,
    op,
    values,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

vi.mock('@data/registry-template.js', () => ({
  transformRegistryTemplate: vi.fn((d) => ({ ...d, transformed: true })),
  transformRegistryTemplateForServer: vi.fn((d) => ({ server: d })),
  transformRegistryDynamicVariable: vi.fn((d) => ({ ...d, kind: 'var' })),
}))

import {
  registryTemplateSearchByApi,
  createRegistryTemplateApi,
  updateRegistryTemplateApi,
  getRegistryTemplateApi,
  deleteRegistryTemplateApi,
  getRegistryDynamicVariableApi,
} from '../registry-template-api.js'
import {
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import {
  transformRegistryTemplate,
  transformRegistryTemplateForServer,
  transformRegistryDynamicVariable,
} from '@data/registry-template.js'

describe('registry-template API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('registryTemplateSearchByApi', () => {
    it('POSTs to /deployment/registry/search/byqual with default offset/size', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await registryTemplateSearchByApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/deployment/registry/search/byqual',
        { qualDetails: undefined },
        { params: { offset: 0, size: 1000 }, notify: false }
      )
    })

    it('passes through provided limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({}, 25, 50)
      const opts = api.post.mock.calls[0][2]
      expect(opts.params.offset).toBe(50)
      expect(opts.params.size).toBe(25)
    })

    it('merges additionalParams into params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({}, 10, 0, { sortBy: 'name' })
      expect(api.post.mock.calls[0][2].params.sortBy).toBe('name')
    })

    it('builds qualifications when filter has a name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({ name: 'foo' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('foo')
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
      expect(api.post.mock.calls[0][1].qualDetails).toEqual({
        flat: [expect.objectContaining({ kind: 'name', value: 'foo' })],
      })
    })

    it('builds an "in" name qualification when selectedName has values', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({ selectedName: ['a', 'b'] })
      expect(buildNameFilterQuery).toHaveBeenCalledWith(['a', 'b'], 'in')
    })

    it('skips selectedName qualification when array is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({ selectedName: [] })
      expect(buildNameFilterQuery).not.toHaveBeenCalled()
    })

    it('builds an "in" id qualification when ids is present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({ ids: [1, 2] })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [1, 2],
        'long',
        'db'
      )
    })

    it('builds a "not_in" id qualification when excludedIds is present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({ excludedIds: [3] })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [3],
        'long',
        'db'
      )
    })

    it('treats a present-but-empty ids array as a filter (key existence check)', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await registryTemplateSearchByApi({ ids: [] })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [],
        'long',
        'db'
      )
    })

    it('transforms each item in objectList through transformRegistryTemplate', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const res = await registryTemplateSearchByApi({})
      expect(transformRegistryTemplate).toHaveBeenCalledTimes(2)
      expect(res.items).toEqual([
        { id: 1, transformed: true },
        { id: 2, transformed: true },
      ])
      expect(res.total).toBe(2)
    })

    it('returns an empty items array when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const res = await registryTemplateSearchByApi({})
      expect(res.items).toEqual([])
    })
  })

  describe('createRegistryTemplateApi', () => {
    it('POSTs to /deployment/registry with transformed payload and success message', async () => {
      api.post.mockResolvedValueOnce({ id: 7 })
      const res = await createRegistryTemplateApi({ name: 'tpl' })
      expect(transformRegistryTemplateForServer).toHaveBeenCalledWith({ name: 'tpl' })
      expect(api.post).toHaveBeenCalledWith(
        '/deployment/registry',
        { server: { name: 'tpl' } },
        expect.objectContaining({ message: expect.stringContaining('added_successfully') })
      )
      expect(transformRegistryTemplate).toHaveBeenCalledWith({ id: 7 })
      expect(res).toEqual({ id: 7, transformed: true })
    })
  })

  describe('updateRegistryTemplateApi', () => {
    it('PATCHes /deployment/registry/:id with transformed payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 12, name: 'updated' })
      const res = await updateRegistryTemplateApi({ id: 12, name: 'updated' })
      expect(transformRegistryTemplateForServer).toHaveBeenCalledWith({ id: 12, name: 'updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/deployment/registry/12',
        { server: { id: 12, name: 'updated' } },
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
      expect(res.transformed).toBe(true)
    })
  })

  describe('getRegistryTemplateApi', () => {
    it('GETs /deployment/registry/:id and transforms response', async () => {
      api.get.mockResolvedValueOnce({ id: 9, name: 'x' })
      const res = await getRegistryTemplateApi(9)
      expect(api.get).toHaveBeenCalledWith('/deployment/registry/9')
      expect(transformRegistryTemplate).toHaveBeenCalledWith({ id: 9, name: 'x' })
      expect(res).toEqual({ id: 9, name: 'x', transformed: true })
    })
  })

  describe('deleteRegistryTemplateApi', () => {
    it('DELETEs /deployment/registry/:id with success message', async () => {
      api.delete.mockResolvedValueOnce(undefined)
      await deleteRegistryTemplateApi(42)
      expect(api.delete).toHaveBeenCalledWith(
        '/deployment/registry/42',
        expect.objectContaining({ message: expect.stringContaining('deleted_successfully') })
      )
    })
  })

  describe('getRegistryDynamicVariableApi', () => {
    it('GETs the dynamic variable list endpoint', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRegistryDynamicVariableApi()
      expect(api.get).toHaveBeenCalledWith('/deployment/registry/dynamicvariable/list')
    })

    it('transforms each item via transformRegistryDynamicVariable', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const res = await getRegistryDynamicVariableApi()
      expect(transformRegistryDynamicVariable).toHaveBeenCalledTimes(2)
      expect(res.items).toEqual([
        { id: 1, kind: 'var' },
        { id: 2, kind: 'var' },
      ])
      expect(res.total).toBe(2)
    })

    it('returns empty items when objectList is missing', async () => {
      api.get.mockResolvedValueOnce({})
      const res = await getRegistryDynamicVariableApi()
      expect(res.items).toEqual([])
    })
  })
})
