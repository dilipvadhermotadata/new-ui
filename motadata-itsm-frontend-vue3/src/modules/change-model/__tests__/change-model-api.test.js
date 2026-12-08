import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

const { mockIsPortalLogin } = vi.hoisted(() => ({
  mockIsPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: mockIsPortalLogin,
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, supportData: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildNameFilterQuery: vi.fn((f) => ({ nameFilter: f })),
  buildRelationalQualificationStructure: vi.fn((...args) => ({ rel: args })),
  transformQualification: vi.fn((q) => ({ ...q, transformed: true })),
  transformQualificationForServer: vi.fn((q) => ({ ...q, forServer: true })),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('lodash/sortBy', () => ({
  default: vi.fn((arr) => arr),
}))

import api from '@/api'
import {
  getSupportDataApi,
  createChangeModelApi,
  getChangeModelApi,
  getChangeModelsApi,
  updateChangeModelApi,
  toggleEnableApi,
  deleteChangeModelApi,
} from '../change-model-api'
import { transformSupportData } from '@/data/workflow'
import {
  buildFlatQualificationStructure,
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
} from '@/data/qualification'

describe('change-model-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getSupportDataApi ───────────────────────────────────────
  describe('getSupportDataApi', () => {
    it('GETs <model>/transitionModel/supportedData when no id', async () => {
      api.get.mockResolvedValueOnce({ qualifications: [] })
      await getSupportDataApi('request')
      expect(api.get).toHaveBeenCalledWith('request/transitionModel/supportedData')
    })

    it('GETs <model>/<id>/transitionModel/supportedData when id provided', async () => {
      api.get.mockResolvedValueOnce({})
      await getSupportDataApi('request', 42)
      expect(api.get).toHaveBeenCalledWith('request/42/transitionModel/supportedData')
    })

    it('transforms response through transformSupportData', async () => {
      const raw = { qualifications: [] }
      api.get.mockResolvedValueOnce(raw)
      const result = await getSupportDataApi('request')
      expect(transformSupportData).toHaveBeenCalledWith(raw)
      expect(result.supportData).toBe(true)
    })
  })

  // ── createChangeModelApi ────────────────────────────────────
  describe('createChangeModelApi', () => {
    it('POSTs to /transitionModel', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createChangeModelApi({
        name: 'New Model',
        moduleName: 'request',
        states: [],
        enabled: true,
      })
      expect(api.post).toHaveBeenCalledWith(
        '/transitionModel',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms enabled to disabled=false in payload', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createChangeModelApi({ name: 'M', moduleName: 'request', states: [], enabled: true })
      const body = api.post.mock.calls[0][1]
      expect(body.disabled).toBe(false)
    })

    it('transforms enabled=false to disabled=true in payload', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createChangeModelApi({ name: 'M', moduleName: 'request', states: [], enabled: false })
      const body = api.post.mock.calls[0][1]
      expect(body.disabled).toBe(true)
    })

    it('sets model from moduleName', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createChangeModelApi({ name: 'M', moduleName: 'change', states: [], enabled: true })
      const body = api.post.mock.calls[0][1]
      expect(body.model).toBe('change')
    })

    it('includes parentId as serviceCatalogId when provided', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createChangeModelApi({
        name: 'M',
        moduleName: 'request',
        parentId: 5,
        states: [],
        enabled: true,
      })
      const body = api.post.mock.calls[0][1]
      expect(body.serviceCatalogId).toBe(5)
    })

    it('omits serviceCatalogId when parentId is absent', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createChangeModelApi({ name: 'M', moduleName: 'request', states: [], enabled: true })
      const body = api.post.mock.calls[0][1]
      expect(body).not.toHaveProperty('serviceCatalogId')
    })
  })

  // ── getChangeModelApi ───────────────────────────────────────
  describe('getChangeModelApi', () => {
    it('GETs /transitionModel/<id>', async () => {
      api.get.mockResolvedValueOnce({
        id: 7,
        name: 'M',
        model: 'request',
        transitionModelStates: [],
      })
      await getChangeModelApi(7)
      expect(api.get).toHaveBeenCalledWith('/transitionModel/7', {})
    })

    it('passes extra params to get request', async () => {
      api.get.mockResolvedValueOnce({
        id: 7,
        name: 'M',
        model: 'request',
        transitionModelStates: [],
      })
      await getChangeModelApi(7, { foo: 'bar' })
      expect(api.get).toHaveBeenCalledWith('/transitionModel/7', { foo: 'bar' })
    })

    it('transforms disabled to enabled in response', async () => {
      api.get.mockResolvedValueOnce({
        id: 7,
        name: 'M',
        model: 'request',
        disabled: false,
        transitionModelStates: [],
      })
      const result = await getChangeModelApi(7)
      expect(result.enabled).toBe(true)
    })

    it('maps model to moduleName in response', async () => {
      api.get.mockResolvedValueOnce({
        id: 7,
        name: 'M',
        model: 'problem',
        disabled: false,
        transitionModelStates: [],
      })
      const result = await getChangeModelApi(7)
      expect(result.moduleName).toBe('problem')
    })

    it('maps transitionModelStates to states array', async () => {
      api.get.mockResolvedValueOnce({
        id: 7,
        name: 'M',
        model: 'request',
        transitionModelStates: [
          { fromStatusId: 1, toStatusId: 2, qualification: { groups: [], operators: [] } },
        ],
      })
      const result = await getChangeModelApi(7)
      expect(result.states).toHaveLength(1)
      expect(result.states[0].from).toBe(1)
      expect(result.states[0].to).toBe(2)
    })
  })

  // ── getChangeModelsApi ──────────────────────────────────────
  describe('getChangeModelsApi', () => {
    it('POSTs to /transitionModel/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        '/transitionModel/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('POSTs to /cportal/transitionModel/search/byqual on the support portal', async () => {
      mockIsPortalLogin.mockReturnValueOnce(true)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/transitionModel/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('always builds a moduleName relational qual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'transitionModel.model',
        'in',
        'request',
        'enum'
      )
    })

    it('builds parentId qual when parentId provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request', parentId: 10 })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'transitionModel.serviceCatalogId',
        'equal',
        10,
        'long'
      )
    })

    it('builds name filter qual when filter provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request', filter: 'test' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('test')
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('passes explicit limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request' }, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 50, size: 25 } })
      )
    })

    it('returns items and total from response', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'M', model: 'request', transitionModelStates: [] }],
        totalCount: 1,
      })
      const result = await getChangeModelsApi({ moduleName: 'request' })
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('returns raw items when transform=false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1, raw: true }], totalCount: 1 })
      const result = await getChangeModelsApi({ moduleName: 'request', transform: false })
      expect(result.items[0]).toEqual({ id: 1, raw: true })
    })

    it('returns empty items when objectList is absent', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getChangeModelsApi({ moduleName: 'request' })
      expect(result.items).toEqual([])
    })

    it('sets notify:false on request config', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeModelsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })
  })

  // ── updateChangeModelApi ────────────────────────────────────
  describe('updateChangeModelApi', () => {
    it('PATCHes /transitionModel/<id> with server-transformed body', async () => {
      api.patch.mockResolvedValueOnce({ id: 9 })
      await updateChangeModelApi('request', {
        id: 9,
        name: 'Updated',
        moduleName: 'request',
        states: [],
        enabled: true,
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/transitionModel/9',
        expect.objectContaining({ id: 9, name: 'Updated' }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // ── toggleEnableApi ─────────────────────────────────────────
  describe('toggleEnableApi', () => {
    it('PATCHes /transitionModel/<id> with raw data (not server-transformed)', async () => {
      api.patch.mockResolvedValueOnce({ id: 3, model: 'request', transitionModelStates: [] })
      await toggleEnableApi('request', 3, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/transitionModel/3',
        { disabled: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response through transformChangeModel', async () => {
      api.patch.mockResolvedValueOnce({
        id: 3,
        name: 'M',
        model: 'request',
        disabled: false,
        transitionModelStates: [],
      })
      const result = await toggleEnableApi('request', 3, { disabled: false })
      expect(result.enabled).toBe(true)
      expect(result.moduleName).toBe('request')
    })
  })

  // ── deleteChangeModelApi ────────────────────────────────────
  describe('deleteChangeModelApi', () => {
    it('DELETEs /transitionModel/<id> with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteChangeModelApi('request', 11)
      expect(api.delete).toHaveBeenCalledWith(
        '/transitionModel/11',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})
