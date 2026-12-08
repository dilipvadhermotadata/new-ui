/**
 * Test type: Unit
 * Covers: every export of category-api.js — qual builder branches in search,
 * isPublic path, sort-by-objOrder, payload mappings (create/update/bulkCreate/bulkUpdate),
 * delete/get/keywords, and `transformKeyword` shape.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@/api'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) => `${key}:${JSON.stringify(args)}`),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/category', () => ({
  transformCategory: vi.fn((c) => ({ ...c, transformed: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((value) => ({ kind: 'name', value })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

import {
  searchCategoriesApi,
  createCategoriesApi,
  createCategoryApi,
  removeCategoryApi,
  updateCategoryApi,
  updateCategoriesApi,
  getCategoryApi,
  getCategoryKeywordsApi,
  transformKeyword,
} from '../category-api.js'
import { transformCategory } from '@/data/category'
import { buildNameFilterQuery, buildFlatQualificationStructure } from '@/data/qualification'

vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

describe('category API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('searchCategoriesApi', () => {
    it('POSTs to /<module>/category/search/byqual with default offset/size and no qualDetails', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchCategoriesApi('request', {})
      expect(api.post).toHaveBeenCalledWith(
        '/request/category/search/byqual',
        {},
        { params: { offset: 0, size: 1000 }, notify: false }
      )
    })

    it('uses /public/<module>/... path when isPublic is true', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchCategoriesApi('request', { isPublic: true })
      expect(api.post.mock.calls[0][0]).toBe('/public/request/category/search/byqual')
    })

    it('builds qualDetails when name is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchCategoriesApi('request', { name: 'foo' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('foo')
      expect(api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('builds qualDetails when selectedName is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchCategoriesApi('request', { selectedName: ['a', 'b'] })
      expect(buildNameFilterQuery).toHaveBeenCalledWith(['a', 'b'])
    })

    it('appends provided quals into the flat structure', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      const customQual = { kind: 'custom', op: 'eq', value: 'x' }
      await searchCategoriesApi('request', { quals: [customQual] })
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([customQual])
    })

    it('falls through with no qualDetails when filter has no qual-producing keys', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchCategoriesApi('request', { isPublic: false })
      expect(api.post.mock.calls[0][1]).toEqual({})
    })

    it('passes through limit, offset, and additional params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await searchCategoriesApi('request', {}, 25, 50, { sortBy: 'name' })
      const callOpts = api.post.mock.calls[0][2]
      expect(callOpts.params.size).toBe(25)
      expect(callOpts.params.offset).toBe(50)
      expect(callOpts.params.sortBy).toBe('name')
    })

    it('sorts items by objOrder ascending and runs each through transformCategory', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, objOrder: 3 },
          { id: 2, objOrder: 1 },
          { id: 3, objOrder: 2 },
        ],
        totalCount: 3,
      })
      const res = await searchCategoriesApi('request', {})
      expect(res.items.map((i) => i.id)).toEqual([2, 3, 1])
      expect(transformCategory).toHaveBeenCalledTimes(3)
      expect(res.total).toBe(3)
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const res = await searchCategoriesApi('request', {})
      expect(res.items).toEqual([])
    })
  })

  describe('createCategoriesApi (bulk)', () => {
    it('POSTs to /<module>/category/bulk/create and transforms the array response', async () => {
      api.post.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
      const res = await createCategoriesApi('request', [{ name: 'A' }, { name: 'B' }])

      expect(api.post).toHaveBeenCalledWith(
        'request/category/bulk/create',
        [{ name: 'A' }, { name: 'B' }],
        expect.objectContaining({ message: expect.stringContaining('added_successfully') })
      )
      expect(transformCategory).toHaveBeenCalledTimes(2)
      expect(res).toHaveLength(2)
    })
  })

  describe('createCategoryApi', () => {
    it('uppercases categoryPrefix, defaults arrays, and transforms response', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createCategoryApi('request', {
        name: 'Test',
        categoryPrefix: 'tst',
        color: '#fff',
      })

      const payload = api.post.mock.calls[0][1]
      expect(payload.categoryPrefix).toBe('TST')
      expect(payload.requesterGroupIds).toEqual([])
      expect(payload.companyIds).toEqual([])
      expect(payload.colourCode).toBe('#fff')
      expect(transformCategory).toHaveBeenCalled()
    })

    it('preserves provided arrays', async () => {
      api.post.mockResolvedValueOnce({})
      await createCategoryApi('request', {
        categoryPrefix: 'X',
        color: '#000',
        requesterGroupIds: [1, 2],
        companyIds: [3],
        accessLevel: 'restricted',
      })
      const payload = api.post.mock.calls[0][1]
      expect(payload.requesterGroupIds).toEqual([1, 2])
      expect(payload.companyIds).toEqual([3])
      expect(payload.accessLevel).toBe('restricted')
    })

    it('handles empty categoryPrefix gracefully', async () => {
      api.post.mockResolvedValueOnce({})
      await createCategoryApi('request', { categoryPrefix: undefined, color: '#f' })
      expect(api.post.mock.calls[0][1].categoryPrefix).toBe('')
    })
  })

  describe('removeCategoryApi', () => {
    it('DELETEs /<module>/category/:id with a success message', async () => {
      api.delete.mockResolvedValueOnce(undefined)
      await removeCategoryApi('request', { id: 7 })
      expect(api.delete).toHaveBeenCalledWith(
        'request/category/7',
        expect.objectContaining({ message: expect.stringContaining('removed_successfully') })
      )
    })
  })

  describe('updateCategoryApi', () => {
    it('PATCHes /<module>/category/:id with mapped payload (uppercased prefix, default arrays, colourCode)', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      await updateCategoryApi('request', {
        id: 5,
        name: 'X',
        disabled: false,
        description: 'd',
        categoryPrefix: 'pre',
        color: '#abc',
      })
      const payload = api.patch.mock.calls[0][1]
      expect(payload.name).toBe('X')
      expect(payload.categoryPrefix).toBe('PRE')
      expect(payload.requesterGroupIds).toEqual([])
      expect(payload.companyIds).toEqual([])
      expect(payload.companyWisePrefix).toEqual([])
      expect(payload.colourCode).toBe('#abc')
      expect(transformCategory).toHaveBeenCalled()
    })

    it('preserves companyWisePrefix when provided', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateCategoryApi('request', {
        id: 1,
        categoryPrefix: 'p',
        color: '#000',
        companyWisePrefix: [{ companyId: 1, prefixValue: 'A' }],
      })
      expect(api.patch.mock.calls[0][1].companyWisePrefix).toEqual([
        { companyId: 1, prefixValue: 'A' },
      ])
    })

    it('sends accessLevel and the full requesterIds list for service catalog categories', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateCategoryApi('service_catalog', {
        id: 1,
        categoryPrefix: 'p',
        color: '#000',
        accessLevel: 'restricted',
        requesterGroupIds: [12],
        requesterIds: [5501, 5502],
      })
      const payload = api.patch.mock.calls[0][1]
      expect(payload.accessLevel).toBe('restricted')
      expect(payload.requesterGroupIds).toEqual([12])
      expect(payload.requesterIds).toEqual([5501, 5502])
    })

    it('omits requesterIds for categories without an access level', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateCategoryApi('request', { id: 1, categoryPrefix: 'p', color: '#000' })
      expect(api.patch.mock.calls[0][1]).not.toHaveProperty('requesterIds')
    })
  })

  describe('updateCategoriesApi (bulk)', () => {
    it('PATCHes /<module>/category/bulk/update with id-keyed payload of name+order', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateCategoriesApi('request', [
        { id: 1, name: 'A', order: 1 },
        { id: 2, name: 'B', order: 2 },
      ])
      const payload = api.patch.mock.calls[0][1]
      expect(payload).toEqual({
        1: { name: 'A', objOrder: 1 },
        2: { name: 'B', objOrder: 2 },
      })
    })
  })

  describe('getCategoryApi', () => {
    it('GETs and transforms', async () => {
      api.get.mockResolvedValueOnce({ id: 9, name: 'X' })
      const res = await getCategoryApi('request', 9)
      expect(api.get).toHaveBeenCalledWith('request/category/9')
      expect(transformCategory).toHaveBeenCalledWith({ id: 9, name: 'X' })
      expect(res.transformed).toBe(true)
    })
  })

  describe('getCategoryKeywordsApi', () => {
    it('GETs /<flotoModel>/static/keywords and groups by groupName', async () => {
      api.get.mockResolvedValueOnce({
        keywords: [
          { keyword: 'a', displayName: 'Alpha', fieldType: 'text' },
          { keyword: 'b', displayName: 'Beta', fieldType: 'text' },
        ],
      })
      const res = await getCategoryKeywordsApi('category')
      expect(api.get).toHaveBeenCalledWith('/category/static/keywords')
      // Every keyword is grouped by tc('category') which is mocked → 'category'
      expect(res).toHaveProperty('category')
      expect(res.category).toHaveLength(2)
      expect(res.category[0]).toMatchObject({
        keyword: 'a',
        name: 'Alpha',
        group: 'category',
        customFieldType: 'text',
      })
    })

    it('uses provided groupName when supplied', async () => {
      api.get.mockResolvedValueOnce({
        keywords: [{ keyword: 'k', displayName: 'K', fieldType: 'text' }],
      })
      const res = await getCategoryKeywordsApi('category', 'custom_group')
      expect(res).toHaveProperty('custom_group')
    })
  })

  describe('transformKeyword', () => {
    it('maps keyword/displayName/groupName/fieldType/format to flat shape', () => {
      expect(
        transformKeyword({
          keyword: 'k',
          displayName: 'd',
          groupName: 'g',
          fieldType: 't',
          format: 'f',
        })
      ).toEqual({
        keyword: 'k',
        name: 'd',
        group: 'g',
        customFieldType: 't',
        format: 'f',
      })
    })
  })
})
