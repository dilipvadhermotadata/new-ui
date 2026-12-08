/**
 * @testType Unit
 * @covers src/modules/patch-management/api/remote-office-api.js
 * @description Tests CRUD operations for remote office management, including fetching,
 * creating, updating, and deleting remote offices with data transformation and qualification filters.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/remote-office', () => ({
  transformRemoteOffice: vi.fn((d) => ({ ...d, transformed: true })),
  transformRemoteOfficeForServer: vi.fn((d) => ({ ...d, forServer: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(
    (field, op, val) => ({ field, op, val })
  ),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
  buildNameFilterQuery: vi.fn((name, op) => ({ name, op: op || 'contains' })),
}))

import {
  getRemoteOfficesApi,
  updateRemoteOfficesApi,
  createRemoteOfficeApi,
  deleteRemoteOfficeApi,
} from '../remote-office-api'

describe('remote-office-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getRemoteOfficesApi', () => {
    it('calls POST /remoteoffice/search/byqual with no quals when filter is empty', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRemoteOfficesApi({}, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/remoteoffice/search/byqual',
        expect.objectContaining({ qualDetails: undefined }),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('builds qualifications when filter has name', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRemoteOfficesApi({ name: 'Office1' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/remoteoffice/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('builds qualifications when filter has ids', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRemoteOfficesApi({ ids: [1, 2] }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/remoteoffice/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('merges additionalParams', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRemoteOfficesApi({}, 10, 0, { archived: true })
      expect(Api.post).toHaveBeenCalledWith(
        '/remoteoffice/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })

    it('returns transformed items', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getRemoteOfficesApi({}, 10, 0)
      expect(result.items[0]).toHaveProperty('transformed', true)
      expect(result.total).toBe(1)
    })
  })

  describe('updateRemoteOfficesApi', () => {
    it('calls PATCH /remoteoffice/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1 })
      await updateRemoteOfficesApi({ id: 1, name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/remoteoffice/1',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('createRemoteOfficeApi', () => {
    it('calls POST /remoteoffice', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createRemoteOfficeApi({ name: 'New Office' })
      expect(Api.post).toHaveBeenCalledWith(
        '/remoteoffice',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('deleteRemoteOfficeApi', () => {
    it('calls DELETE /remoteoffice/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteRemoteOfficeApi(5)
      expect(Api.delete).toHaveBeenCalledWith(
        '/remoteoffice/5',
        expect.any(Object)
      )
    })
  })
})
