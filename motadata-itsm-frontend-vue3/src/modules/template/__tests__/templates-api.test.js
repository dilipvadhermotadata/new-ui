import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockIsPortalLogin } = vi.hoisted(() => ({
  mockIsPortalLogin: vi.fn(() => false),
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: mockIsPortalLogin,
}))

vi.mock('@data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ field: 'name', val: name })),
  buildRelationalQualificationStructure: vi.fn(() => ({ field: 'disabled', val: false })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

vi.mock('@data/template', () => ({
  transformTemplate: vi.fn((d) => ({ ...d, _client: true })),
  transformTemplateForServer: vi.fn((mod, d) => ({ ...d, _server: true, mod })),
  transformTemplateForList: vi.fn((d) => ({ ...d, _list: true })),
}))

import Api from '@api'
import {
  getTemplatesApi,
  createTemplateApi,
  getTemplateApi,
  updateTemplateApi,
  toggleEnableApi,
  deleteTemplateApi,
} from '../templates-api'

describe('templates-api.js', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getTemplatesApi', () => {
    it('POSTs to /{moduleName}/template/search/byqual when not portal', async () => {
      mockIsPortalLogin.mockReturnValue(false)
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request' })
      expect(Api.post.mock.calls[0][0]).toBe('/request/template/search/byqual')
    })

    it('POSTs to /cportal/{moduleName}/template/search/byqual when portal login', async () => {
      mockIsPortalLogin.mockReturnValue(true)
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request' })
      expect(Api.post.mock.calls[0][0]).toBe('/cportal/request/template/search/byqual')
    })

    it('sends empty body when filter is falsy', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request', filter: null })
      expect(Api.post.mock.calls[0][1]).toEqual({})
    })

    it('sends qualDetails when filter is provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request', filter: { name: 'test' } })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('sends qualDetails with enabled filter when filter.enabled is true', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request', filter: { enabled: true } })
      expect(Api.post.mock.calls[0][1].qualDetails).toBeDefined()
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request' }, undefined, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('sends provided limit as size', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request' }, 20, 0)
      expect(Api.post.mock.calls[0][2].params.size).toBe(20)
    })

    it('defaults offset to 0', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTemplatesApi({ moduleName: 'request' })
      expect(Api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('transforms items with transformTemplateForList when transform=true', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getTemplatesApi({ moduleName: 'request', transform: true })
      expect(result.items[0]._list).toBe(true)
    })

    it('skips transform when transform=false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getTemplatesApi({ moduleName: 'request', transform: false })
      expect(result.items[0]._list).toBeUndefined()
    })

    it('handles null objectList', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getTemplatesApi({ moduleName: 'request' })
      expect(result.items).toHaveLength(0)
    })
  })

  describe('createTemplateApi', () => {
    it('POSTs to /{moduleName}/template', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createTemplateApi('request', { name: 'T1' })
      expect(Api.post).toHaveBeenCalledWith(
        '/request/template',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })
  })

  describe('getTemplateApi', () => {
    it('GETs /{moduleName}/template/{id}', async () => {
      Api.get.mockResolvedValueOnce({ id: 5 })
      await getTemplateApi('request', 5)
      expect(Api.get).toHaveBeenCalledWith('/request/template/5')
    })

    it('returns client-transformed template', async () => {
      Api.get.mockResolvedValueOnce({ id: 5 })
      const result = await getTemplateApi('request', 5)
      expect(result._client).toBe(true)
    })
  })

  describe('updateTemplateApi', () => {
    it('PATCHes /{moduleName}/template/{id}', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updateTemplateApi('request', { id: 3, name: 'T2' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/request/template/3',
        expect.objectContaining({ _server: true }),
        expect.any(Object)
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes {moduleName}/template/{id} (no leading slash)', async () => {
      Api.patch.mockResolvedValueOnce({ id: 7 })
      await toggleEnableApi('request', 7, { disabled: false })
      expect(Api.patch.mock.calls[0][0]).toBe('request/template/7')
    })

    it('returns list-transformed item', async () => {
      Api.patch.mockResolvedValueOnce({ id: 7 })
      const result = await toggleEnableApi('request', 7, { disabled: false })
      expect(result._list).toBe(true)
    })
  })

  describe('deleteTemplateApi', () => {
    it('DELETEs /{moduleName}/template/{id}', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteTemplateApi('request', 9)
      expect(Api.delete).toHaveBeenCalledWith('/request/template/9', expect.any(Object))
    })
  })
})
