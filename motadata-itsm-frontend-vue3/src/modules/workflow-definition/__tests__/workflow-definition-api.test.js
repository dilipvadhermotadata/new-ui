import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))
vi.mock('@/data/workflow-definition', () => ({
  transformWorkflowDefinitionForServer: vi.fn((d) => d),
  transformWorkflowDefinitionForList: vi.fn((d) => ({ ...d, transformed: true })),
  transformWorkflowDefinition: vi.fn((d) => ({ ...d, transformed: true })),
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))

import api from '@/api'
import {
  createWorkflowDefinitionApi,
  getWorkflowDefinitionApi,
  getWorkflowDefinitionsApi,
  updateWorkflowDefinitionApi,
  bulkUpdateWorkflowDefinitionApi,
  toggleEnableApi,
  deleteWorkflowDefinitionApi,
} from '../workflow-definition-api'

describe('workflow-definition-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createWorkflowDefinitionApi', () => {
    it('posts to the correct endpoint', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createWorkflowDefinitionApi({ name: 'Test Pattern' })
      expect(api.post).toHaveBeenCalledWith(
        '/workflow-definition',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getWorkflowDefinitionApi', () => {
    it('fetches and transforms a definition', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'Pattern' })
      const result = await getWorkflowDefinitionApi(5)
      expect(api.get).toHaveBeenCalledWith('/workflow-definition/5')
      expect(result.transformed).toBe(true)
    })
  })

  describe('getWorkflowDefinitionsApi', () => {
    it('posts search query and returns items', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getWorkflowDefinitionsApi({}, 10, 0)
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getWorkflowDefinitionsApi({}, 10, 0)
      expect(result.items).toHaveLength(0)
    })
  })

  describe('updateWorkflowDefinitionApi', () => {
    it('patches the definition', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateWorkflowDefinitionApi({ id: 10, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/workflow-definition/10',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('bulkUpdateWorkflowDefinitionApi', () => {
    it('sends bulk update payload', async () => {
      api.patch.mockResolvedValueOnce({})
      await bulkUpdateWorkflowDefinitionApi([
        { id: 1, order: 0 },
        { id: 2, order: 1 },
      ])
      expect(api.patch).toHaveBeenCalledWith(
        '/workflow-definition/bulk/update',
        { 1: { objOrder: 0 }, 2: { objOrder: 1 } },
        expect.any(Object)
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('patches and transforms the result', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, disabled: false })
      const result = await toggleEnableApi(1, { disabled: false })
      expect(result.transformed).toBe(true)
    })
  })

  describe('deleteWorkflowDefinitionApi', () => {
    it('deletes the definition', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteWorkflowDefinitionApi(10)
      expect(api.delete).toHaveBeenCalledWith(
        '/workflow-definition/10',
        expect.any(Object)
      )
    })
  })

  describe('getWorkflowDefinitionsApi - buildQualifications branches', () => {
    it('builds qualification for name filter', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({ name: 'test-name' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'test-name',
        'string',
        'db'
      )
    })

    it('builds qualification for filterType enabled', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({ filterType: 'enabled' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('builds qualification for filterType disabled', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({ filterType: 'disabled' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('builds qualification for type filter', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({ type: 'discovery' }, 10, 0)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'type',
        'equal',
        'discovery',
        'enum',
        'db'
      )
    })

    it('builds all qualifications when all factors provided', async () => {
      const { buildRelationalQualificationStructure, buildFlatQualificationStructure } = await import('@/data/qualification')
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({ name: 'test', filterType: 'enabled', type: 'classification' }, 10, 0)
      // 3 qualification calls for name, filterType, and type
      expect(buildRelationalQualificationStructure).toHaveBeenCalledTimes(3)
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
    })

    it('uses default offset 0 when not provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({}, undefined, undefined)
      expect(api.post).toHaveBeenCalledWith(
        '/workflow-definition/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('passes custom limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({}, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        '/workflow-definition/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 50, size: 25 },
        })
      )
    })
  })

  describe('createWorkflowDefinitionApi', () => {
    it('returns the API response', async () => {
      api.post.mockResolvedValueOnce({ id: 99, name: 'New Pattern' })
      const result = await createWorkflowDefinitionApi({ name: 'New Pattern' })
      expect(result).toEqual({ id: 99, name: 'New Pattern' })
    })
  })

  describe('updateWorkflowDefinitionApi', () => {
    it('calls patch with correct endpoint and transforms the payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 10 })
      const result = await updateWorkflowDefinitionApi({ id: 10, name: 'Updated Pattern' })
      expect(api.patch).toHaveBeenCalledWith(
        '/workflow-definition/10',
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(result).toEqual({ id: 10 })
    })
  })

  describe('toggleEnableApi', () => {
    it('calls patch with correct endpoint and transforms result', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, disabled: true })
      const result = await toggleEnableApi(5, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/workflow-definition/5',
        { disabled: true },
        expect.any(Object)
      )
      expect(result.transformed).toBe(true)
    })
  })

  describe('getWorkflowDefinitionsApi edge cases', () => {
    it('builds no qualifications when no factors provided', async () => {
      const { buildRelationalQualificationStructure } = await import('@/data/qualification')
      buildRelationalQualificationStructure.mockClear()
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getWorkflowDefinitionsApi({}, 10, 0)
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
    })

    it('transforms each item in objectList', async () => {
      const { transformWorkflowDefinitionForList } = await import('@/data/workflow-definition')
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }, { id: 3 }],
        totalCount: 3,
      })
      const result = await getWorkflowDefinitionsApi({}, 10, 0)
      expect(result.items).toHaveLength(3)
      expect(transformWorkflowDefinitionForList).toHaveBeenCalledTimes(3)
    })
  })

  describe('createWorkflowDefinitionApi', () => {
    it('uses transformWorkflowDefinitionForServer for payload', async () => {
      const { transformWorkflowDefinitionForServer } = await import('@/data/workflow-definition')
      api.post.mockResolvedValueOnce({ id: 50 })
      await createWorkflowDefinitionApi({ name: 'Test', type: 'discovery' })
      expect(transformWorkflowDefinitionForServer).toHaveBeenCalledWith({ name: 'Test', type: 'discovery' })
    })
  })

  describe('updateWorkflowDefinitionApi', () => {
    it('returns the raw API response', async () => {
      api.patch.mockResolvedValueOnce({ id: 10, updated: true })
      const result = await updateWorkflowDefinitionApi({ id: 10, name: 'Upd' })
      expect(result).toEqual({ id: 10, updated: true })
    })
  })

  describe('deleteWorkflowDefinitionApi', () => {
    it('uses correct delete endpoint and message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteWorkflowDefinitionApi(7)
      expect(api.delete).toHaveBeenCalledWith('/workflow-definition/7', expect.objectContaining({ message: expect.any(String) }))
    })
  })
})
