import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'flat', quals })),
  buildNameFilterQuery: vi.fn((name) => ({ type: 'name', name })),
}))

import Api from '@api'
import {
  transformBusinessServiceForServer,
  getBusinessServiceApi,
  createBusinessServiceApi,
  updateBusinessServiceApi,
  deleteBusinessServiceApi,
} from '../business-service-api'
import { buildFlatQualificationStructure, buildNameFilterQuery } from '@data/qualification'

describe('business-service-api.js (module layer)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformBusinessServiceForServer', () => {
    it('maps id, name, description', () => {
      expect(
        transformBusinessServiceForServer({ id: 1, name: 'Test', description: 'Desc' })
      ).toEqual({
        id: 1,
        name: 'Test',
        description: 'Desc',
      })
    })

    it('omits extra fields like archived', () => {
      const result = transformBusinessServiceForServer({
        id: 2,
        name: 'A',
        description: 'B',
        archived: true,
      })
      expect(result).not.toHaveProperty('archived')
    })

    it('preserves undefined description', () => {
      const result = transformBusinessServiceForServer({ id: 3, name: 'C', description: undefined })
      expect(result.description).toBeUndefined()
    })
  })

  describe('getBusinessServiceApi', () => {
    it('calls POST to /businessservice/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/businessservice/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends empty body when no filter/selectedName/quals provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({})
      expect(Api.post).toHaveBeenCalledWith(expect.any(String), {}, expect.any(Object))
    })

    it('uses default offset 0 and size 1000 when no limit/offset given', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('uses provided limit and offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({}, 20, 40)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 40, size: 20 }) })
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({}, undefined, 5)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000, offset: 5 }) })
      )
    })

    it('sets notify:false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })

    it('builds qualDetails body when filter is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({ filter: 'email' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('email')
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
      const body = Api.post.mock.calls[0][1]
      expect(body).toHaveProperty('qualDetails')
    })

    it('builds qualDetails body when selectedName is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({ selectedName: 'vpn' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('vpn')
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
    })

    it('builds qualDetails body when quals array is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({ quals: [{ field: 'name', value: 'test' }] })
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
      const body = Api.post.mock.calls[0][1]
      expect(body).toHaveProperty('qualDetails')
    })

    it('sends empty body when filter is empty string', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({ filter: '' })
      expect(Api.post).toHaveBeenCalledWith(expect.any(String), {}, expect.any(Object))
    })

    it('transforms response items correctly', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Email', description: 'Mail', removed: false }],
        totalCount: 1,
      })
      const result = await getBusinessServiceApi({})
      expect(result.items[0]).toMatchObject({
        id: 1,
        key: 1,
        value: 1,
        name: 'Email',
        label: 'Email',
        description: 'Mail',
        archived: false,
      })
    })

    it('returns total from response', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 42 })
      const result = await getBusinessServiceApi({})
      expect(result.total).toBe(42)
    })

    it('returns empty items array when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getBusinessServiceApi({})
      expect(result.items).toEqual([])
    })

    it('maps removed:true to archived:true on items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 3, name: 'Test', removed: true }],
      })
      const result = await getBusinessServiceApi({})
      expect(result.items[0].archived).toBe(true)
    })

    it('spreads extra params into request params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getBusinessServiceApi({}, undefined, undefined, { archived: true })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ archived: true }) })
      )
    })
  })

  describe('createBusinessServiceApi', () => {
    it('calls POST to /businessservice', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createBusinessServiceApi({ name: 'Email Service', description: 'Desc' })
      expect(Api.post).toHaveBeenCalledWith(
        '/businessservice',
        expect.objectContaining({ name: 'Email Service' }),
        expect.any(Object)
      )
    })

    it('transforms service through transformBusinessServiceForServer before sending', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createBusinessServiceApi({
        id: undefined,
        name: 'New',
        description: 'D',
        archived: true,
      })
      const body = Api.post.mock.calls[0][1]
      expect(body).not.toHaveProperty('archived')
    })

    it('includes success message in request options', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createBusinessServiceApi({ name: 'x', description: '' })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('updateBusinessServiceApi', () => {
    it('calls PATCH to /businessservice/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5 })
      await updateBusinessServiceApi({ id: 5, name: 'Updated', description: 'D' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/businessservice/5',
        expect.objectContaining({ name: 'Updated' }),
        expect.any(Object)
      )
    })

    it('transforms payload via transformBusinessServiceForServer', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateBusinessServiceApi({ id: 2, name: 'x', description: '', archived: true })
      const body = Api.patch.mock.calls[0][1]
      expect(body).not.toHaveProperty('archived')
    })

    it('includes success message in request options', async () => {
      Api.patch.mockResolvedValueOnce({})
      await updateBusinessServiceApi({ id: 1, name: 'x', description: '' })
      expect(Api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('deleteBusinessServiceApi', () => {
    it('calls DELETE to /businessservice/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteBusinessServiceApi(7)
      expect(Api.delete).toHaveBeenCalledWith('/businessservice/7', expect.any(Object))
    })

    it('includes success message in request options', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteBusinessServiceApi(1)
      expect(Api.delete).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})

describe('getBusinessServiceApi on the support portal', () => {
  it('calls /cportal/businessservice/search/byqual', async () => {
    const { isPortalLogin } = await import('@/utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [] })
    await getBusinessServiceApi({})
    expect(Api.post).toHaveBeenCalledWith(
      '/cportal/businessservice/search/byqual',
      expect.anything(),
      expect.anything()
    )
  })
})
