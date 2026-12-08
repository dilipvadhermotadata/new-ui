import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

const mockTransformResponseTemplate = vi.fn((d) => ({ ...d, transformed: true }))
const mockTransformResponseTemplateForServer = vi.fn((d) => ({ ...d, serverTransformed: true }))
const mockBuildRelationalQualificationStructure = vi.fn((field, op, val) => ({ field, op, val }))
const mockBuildFlatQualificationStructure = vi.fn((quals) => ({ flat: quals }))

vi.mock('@/data/response-template', () => ({
  transformResponseTemplate: (...args) => mockTransformResponseTemplate(...args),
  transformResponseTemplateForServer: (...args) => mockTransformResponseTemplateForServer(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: (...args) =>
    mockBuildRelationalQualificationStructure(...args),
  buildFlatQualificationStructure: (...args) => mockBuildFlatQualificationStructure(...args),
}))

import api from '@/api'
import {
  getResponseTemplatesApi,
  createResponseTemplateApi,
  getResponseTemplateApi,
  updateResponseTemplateApi,
  deleteResponseTemplateApi,
} from '../response-template-api'

describe('response-template-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getResponseTemplatesApi ────────────────────────────────
  describe('getResponseTemplatesApi', () => {
    it('calls POST responsetemplate/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        'responsetemplate/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('passes offset and size as query params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({}, 25, 50)
      const callArgs = api.post.mock.calls[0][2]
      expect(callArgs.params).toEqual({ offset: 50, size: 25 })
    })

    it('defaults offset to 0 when not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({}, 10)
      expect(api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({})
      expect(api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('returns items mapped through transformResponseTemplate', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getResponseTemplatesApi({}, 10, 0)
      expect(mockTransformResponseTemplate).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
    })

    it('returns total from totalCount', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 42 })
      const result = await getResponseTemplatesApi({}, 10, 0)
      expect(result.total).toBe(42)
    })

    it('handles empty objectList gracefully', async () => {
      api.post.mockResolvedValueOnce({ objectList: undefined, totalCount: 0 })
      const result = await getResponseTemplatesApi({}, 10, 0)
      expect(result.items).toEqual([])
    })

    it('sets qualDetails when filter has name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({ name: 'Test' }, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
    })

    it('sets qualDetails when filter has enabled', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({ enabled: true }, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
    })

    it('leaves qualDetails undefined when filter is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({}, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeUndefined()
    })

    it('builds name qualification with contains operator', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({ name: 'hello' }, 10, 0)
      expect(mockBuildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'hello',
        'string',
        'db'
      )
    })

    it('builds enabled qualification as disabled=false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getResponseTemplatesApi({ enabled: true }, 10, 0)
      expect(mockBuildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })
  })

  // ── createResponseTemplateApi ──────────────────────────────
  describe('createResponseTemplateApi', () => {
    it('calls POST /responsetemplate', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createResponseTemplateApi({ name: 'New' })
      expect(api.post).toHaveBeenCalledWith(
        '/responsetemplate',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms data with transformResponseTemplateForServer before sending', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createResponseTemplateApi({ name: 'New' })
      expect(mockTransformResponseTemplateForServer).toHaveBeenCalledWith({ name: 'New' })
    })

    it('transforms response with transformResponseTemplate', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createResponseTemplateApi({ name: 'New' })
      expect(mockTransformResponseTemplate).toHaveBeenCalledTimes(1)
      expect(result.transformed).toBe(true)
    })
  })

  // ── getResponseTemplateApi ─────────────────────────────────
  describe('getResponseTemplateApi', () => {
    it('calls GET responsetemplate/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      await getResponseTemplateApi(5)
      expect(api.get).toHaveBeenCalledWith('responsetemplate/5')
    })

    it('transforms response with transformResponseTemplate', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      const result = await getResponseTemplateApi(5)
      expect(mockTransformResponseTemplate).toHaveBeenCalledTimes(1)
      expect(result.transformed).toBe(true)
    })
  })

  // ── updateResponseTemplateApi ──────────────────────────────
  describe('updateResponseTemplateApi', () => {
    it('calls PATCH /responsetemplate/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateResponseTemplateApi({ id: 3, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/responsetemplate/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms data with transformResponseTemplateForServer before sending', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateResponseTemplateApi({ id: 3, name: 'Updated' })
      expect(mockTransformResponseTemplateForServer).toHaveBeenCalledWith({ id: 3, name: 'Updated' })
    })

    it('transforms response with transformResponseTemplate', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateResponseTemplateApi({ id: 3 })
      expect(mockTransformResponseTemplate).toHaveBeenCalledTimes(1)
      expect(result.transformed).toBe(true)
    })
  })

  // ── deleteResponseTemplateApi ──────────────────────────────
  describe('deleteResponseTemplateApi', () => {
    it('calls DELETE /responsetemplate/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteResponseTemplateApi(9)
      expect(api.delete).toHaveBeenCalledWith('/responsetemplate/9', expect.any(Object))
    })
  })
})
