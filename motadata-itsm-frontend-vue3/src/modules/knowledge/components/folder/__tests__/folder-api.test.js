import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

const { mockIsPortalLogin } = vi.hoisted(() => ({
  mockIsPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: mockIsPortalLogin,
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@data/knowledge', () => ({
  transformFolderForServer: vi.fn((d) => ({ server: true, ...d })),
  transformFolder: vi.fn((d) => ({ folder: true, ...d })),
}))

vi.mock('@data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name, op = 'eq') => ({ name, op })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildRelationalQualificationStructure: vi.fn((p, op, v, t) => ({ p, op, v, t })),
}))

import {
  searchFoldersApi,
  addFolderApi,
  removeFolderApi,
  updateFolderApi,
  updateFoldersApi,
} from '../folder-api'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('searchFoldersApi', () => {
  it('POSTs to /:moduleName/objectGroup/search/byqual with paging', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchFoldersApi('knowledge', {}, 25, 50)
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/objectGroup/search/byqual',
      {},
      { params: { offset: 50, size: 25 }, notify: false }
    )
  })

  it('uses /public prefix when publicOnly is true', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', { publicOnly: true }, 10, 0)
    expect(api.post.mock.calls[0][0]).toBe('/public/knowledge/objectGroup/search/byqual')
  })

  it('uses /cportal prefix on the support portal', async () => {
    mockIsPortalLogin.mockReturnValueOnce(true)
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', { publicOnly: true }, 10, 0)
    expect(api.post.mock.calls[0][0]).toBe('/cportal/knowledge/objectGroup/search/byqual')
  })

  it('builds a name filter when name is provided', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', { name: 'foo' }, 10, 0)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toEqual({ name: 'foo', op: 'eq' })
  })

  it('builds an "in" name filter when selectedName is non-empty', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', { selectedName: ['a', 'b'] }, 10, 0)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toEqual({ name: ['a', 'b'], op: 'in' })
  })

  it('builds an id qualification when ids is non-empty', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', { ids: [1, 2] }, 10, 0)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toMatchObject({ p: 'id', op: 'in', v: [1, 2] })
  })

  it('omits qualDetails entirely when no filters are provided', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', {}, 10, 0)
    expect(api.post.mock.calls[0][1]).toEqual({})
  })

  it('defaults size to 1000 when limit is undefined', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', {})
    expect(api.post.mock.calls[0][2].params.size).toBe(1000)
  })

  it('forwards additionalParams into params', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await searchFoldersApi('knowledge', {}, 10, 0, { archived: true })
    expect(api.post.mock.calls[0][2].params).toMatchObject({ archived: true })
  })

  it('returns transformed items sorted by objOrder', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [
        { id: 2, objOrder: 2 },
        { id: 1, objOrder: 1 },
      ],
      totalCount: 2,
    })
    const result = await searchFoldersApi('knowledge', {}, 10, 0)
    expect(result.total).toBe(2)
    expect(result.items[0].id).toBe(1)
    expect(result.items[1].id).toBe(2)
    expect(result.items[0].folder).toBe(true)
  })

  it('returns empty items when objectList is missing', async () => {
    api.post.mockResolvedValueOnce({ totalCount: 0 })
    const result = await searchFoldersApi('knowledge', {}, 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('addFolderApi', () => {
  it('POSTs to /:moduleName/objectGroup with transformed payload', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    await addFolderApi('knowledge', { name: 'X' })
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/objectGroup',
      expect.objectContaining({ server: true, name: 'X' }),
      expect.objectContaining({ message: 'created_successfully' })
    )
  })
})

describe('removeFolderApi', () => {
  it('DELETEs /:moduleName/objectGroup/:id', async () => {
    api.delete.mockResolvedValueOnce({})
    await removeFolderApi('knowledge', 5)
    expect(api.delete).toHaveBeenCalledWith(
      '/knowledge/objectGroup/5',
      expect.objectContaining({ message: 'deleted_successfully' })
    )
  })
})

describe('updateFolderApi', () => {
  it('PATCHes /:moduleName/objectGroup/:id with transformed payload', async () => {
    api.patch.mockResolvedValueOnce({ id: 5 })
    await updateFolderApi('knowledge', { id: 5, name: 'Y' })
    expect(api.patch).toHaveBeenCalledWith(
      '/knowledge/objectGroup/5',
      expect.objectContaining({ server: true, id: 5, name: 'Y' }),
      expect.objectContaining({ message: 'updated_successfully' })
    )
  })
})

describe('updateFoldersApi', () => {
  it('PATCHes the bulk endpoint with id-keyed objOrder map', async () => {
    api.patch.mockResolvedValueOnce({})
    await updateFoldersApi('knowledge', [
      { id: 1, order: 10 },
      { id: 2, order: 20 },
    ])
    expect(api.patch).toHaveBeenCalledWith(
      '/knowledge/objectGroup/bulk/update',
      {
        1: { objOrder: 10 },
        2: { objOrder: 20 },
      },
      expect.objectContaining({ message: 'updated_successfully' })
    )
  })
})
