import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const { mockBuildFlat, mockBuildRel } = vi.hoisted(() => ({
  mockBuildFlat: vi.fn((quals) => ({ flat: quals })),
  mockBuildRel: vi.fn((field, op, value) => ({ relQual: { field, op, value } })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

const { mockIsLoggedIn } = vi.hoisted(() => ({
  mockIsLoggedIn: vi.fn(() => true),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: mockBuildFlat,
  buildRelationalQualificationStructure: mockBuildRel,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))
vi.mock('@utils/auth', () => ({ isPortalLogin: vi.fn(() => false), isLoggedIn: mockIsLoggedIn }))

import {
  searchCustomScriptApi,
  createCustomScriptApi,
  getCustomScriptApi,
  updateCustomScriptApi,
  deleteCustomScriptApi,
} from '../custom-script-api'

describe('custom-script-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsLoggedIn.mockReturnValue(true)
  })

  describe('searchCustomScriptApi', () => {
    it('POSTs /customscript/search/byqual when logged in', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchCustomScriptApi({}, 25, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/customscript/search/byqual')
    })

    it('prefixes /public when not logged in', async () => {
      mockIsLoggedIn.mockReturnValue(false)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchCustomScriptApi({}, 25, 0)
      expect(mockApi.post.mock.calls[0][0]).toBe('/public/customscript/search/byqual')
    })

    it('omits qualDetails when no ids/name in filter', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchCustomScriptApi({}, 25, 0)
      expect(mockApi.post.mock.calls[0][1]).toEqual({ qualDetails: undefined })
      expect(mockBuildRel).not.toHaveBeenCalled()
    })

    it('builds id+name qualifications when both filters provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchCustomScriptApi({ ids: [1, 2], name: 'foo' }, 25, 0)
      expect(mockBuildRel).toHaveBeenCalledWith('id', 'in', [1, 2], 'long', 'db')
      expect(mockBuildRel).toHaveBeenCalledWith('name', 'contains', 'foo', 'string', 'db')
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('returns transformed items and total', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1, name: 'A', createdTime: 100 }],
        totalCount: 1,
      })
      const r = await searchCustomScriptApi({}, 25, 0)
      expect(r.items).toEqual([
        { id: 1, name: 'A', description: undefined, content: undefined, createdAt: 100 },
      ])
      expect(r.total).toBe(1)
    })

    it('uses default size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchCustomScriptApi({}, undefined, 0)
      expect(mockApi.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('merges additionalUrlParams', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await searchCustomScriptApi({}, 25, 0, { extra: 'x' })
      expect(mockApi.post.mock.calls[0][2].params).toMatchObject({ extra: 'x' })
    })
  })

  describe('createCustomScriptApi', () => {
    it('POSTs /customscript with transformed payload then transforms result', async () => {
      mockApi.post.mockResolvedValue({ id: 7, name: 'X', createdTime: 50 })
      const r = await createCustomScriptApi({ id: 7, name: 'X', description: 'd', content: 'c' })
      expect(mockApi.post.mock.calls[0][0]).toBe('/customscript')
      expect(mockApi.post.mock.calls[0][1]).toEqual({
        id: 7,
        name: 'X',
        description: 'd',
        content: 'c',
      })
      expect(r).toMatchObject({ id: 7, name: 'X', createdAt: 50 })
    })
  })

  describe('getCustomScriptApi', () => {
    it('GETs /customscript/{id} and transforms', async () => {
      mockApi.get.mockResolvedValue({ id: 5, name: 'Y', createdTime: 99 })
      const r = await getCustomScriptApi(5)
      expect(mockApi.get).toHaveBeenCalledWith('/customscript/5')
      expect(r).toMatchObject({ id: 5, name: 'Y', createdAt: 99 })
    })
  })

  describe('updateCustomScriptApi', () => {
    it('PATCHes /customscript/{id} with transformed payload', async () => {
      mockApi.patch.mockResolvedValue({ id: 9, name: 'Z' })
      await updateCustomScriptApi({ id: 9, name: 'Z', description: 'd', content: 'c' })
      expect(mockApi.patch.mock.calls[0][0]).toBe('/customscript/9')
      expect(mockApi.patch.mock.calls[0][1]).toEqual({
        id: 9,
        name: 'Z',
        description: 'd',
        content: 'c',
      })
    })
  })

  describe('deleteCustomScriptApi', () => {
    it('DELETEs /customscript/{id}', async () => {
      mockApi.delete.mockResolvedValue({})
      await deleteCustomScriptApi(11)
      expect(mockApi.delete).toHaveBeenCalledWith(
        '/customscript/11',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})
