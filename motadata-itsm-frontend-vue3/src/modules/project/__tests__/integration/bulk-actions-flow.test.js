/**
 * Integration: Project Bulk Actions Flow
 * Tests: bulkUpdateApi / bulkDeleteApi / bulkUnarchiveApi / bulkPermanentDeleteApi / bulkUpdateMemberApi
 *
 * Real units: project-api.js bulk functions + @api HTTP client (mocked in setup.js)
 * Contract: correct endpoints, payload shape, success toast, failed item extraction
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@/data/project', () => ({
  transformProjectForList: vi.fn((p) => p),
  transformProjectForServer: vi.fn((p) => p),
  transformProject: vi.fn((p) => p),
  transformMember: vi.fn((m) => m),
}))
vi.mock('@/data/report', () => ({
  transformExportGridDataForServer: vi.fn((d) => d),
}))

import Api from '@api'
import { successToast } from '@ui'
import {
  bulkUpdateApi,
  bulkDeleteApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
  bulkUpdateMemberApi,
  searchProjectsApi,
  updateApi,
} from '../../project-api'

describe('Integration: Project Bulk Actions Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Bulk Update ──
  describe('bulkUpdateApi', () => {
    it('sends objectIds + updateMap and shows toast on success', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkUpdateApi([1, 2], { priorityId: 3 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/project/bulk/update',
        expect.objectContaining({ objectIds: [1, 2] }),
        { notify: true }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items with messages on partial failure', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'Permission denied' }, 3: { userMessage: 'Locked' } },
      })
      const result = await bulkUpdateApi([1, 2, 3], { statusId: 5 })
      expect(result.failed).toHaveLength(2)
      expect(result.failed[0]).toEqual({ id: 2, message: 'Permission denied' })
      expect(result.failed[1]).toEqual({ id: 3, message: 'Locked' })
    })

    it('does not show toast when all items fail', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'Error' } },
      })
      await bulkUpdateApi([1], { statusId: 5 })
      expect(successToast).not.toHaveBeenCalled()
    })
  })

  // ── Bulk Delete (Archive) ──
  describe('bulkDeleteApi', () => {
    it('sends objectIds and shows toast on success', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkDeleteApi([1, 2])
      expect(Api.delete).toHaveBeenCalledWith(
        '/project/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items on partial failure', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'Has tasks' } },
      })
      const result = await bulkDeleteApi([1, 2])
      expect(result.failed).toEqual([{ id: 2, message: 'Has tasks' }])
    })
  })

  // ── Bulk Unarchive ──
  describe('bulkUnarchiveApi', () => {
    it('sends objectIds to unarchive endpoint and resolves { failed: [] }', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUnarchiveApi([1, 2])
      expect(Api.patch).toHaveBeenCalledWith('/project/bulk/unarchive', { objectIds: [1, 2] })
      expect(result.failed).toEqual([])
    })

    it('resolves { failed: [...] } when failerIds present', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: null,
        failerIds: { 1: { userMessage: 'X' } },
      })
      const result = await bulkUnarchiveApi([1])
      expect(result.failed).toEqual([{ id: 1, message: 'X' }])
    })
  })

  // ── Bulk Permanent Delete ──
  describe('bulkPermanentDeleteApi', () => {
    it('sends objectIds to permanent delete endpoint and resolves { failed: [] }', async () => {
      Api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkPermanentDeleteApi([1, 2])
      expect(Api.delete).toHaveBeenCalledWith(
        '/project/bulk/permanentdelete',
        expect.objectContaining({ data: { objectIds: [1, 2] } })
      )
      expect(result.failed).toEqual([])
    })

    it('resolves { failed: [...] } when failerIds present', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: null,
        failerIds: { 1: { userMessage: 'X' } },
      })
      const result = await bulkPermanentDeleteApi([1])
      expect(result.failed).toEqual([{ id: 1, message: 'X' }])
    })
  })

  // ── Bulk Update Member ──
  describe('bulkUpdateMemberApi', () => {
    it('sends role data and returns failed members', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [10],
        failerIds: { 20: { userMessage: 'Invalid role' } },
      })
      const result = await bulkUpdateMemberApi(5, { roleId: 2 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/project/5/member/role',
        { roleId: 2 },
        { notify: true }
      )
      expect(result.failed).toEqual([{ id: 20, message: 'Invalid role' }])
    })

    it('shows toast when members updated successfully', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [10, 20],
        failerIds: {},
      })
      await bulkUpdateMemberApi(5, { roleId: 3 })
      expect(successToast).toHaveBeenCalled()
    })
  })

  // ── Search → Update journey ──
  describe('Full journey: search → update → verify', () => {
    it('search returns items, update modifies one, verify changed', async () => {
      // Step 1: Search
      Api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, name: 'P1', priorityId: 1 },
          { id: 2, name: 'P2', priorityId: 1 },
        ],
        totalCount: 2,
      })
      const searchResult = await searchProjectsApi(null, 10, 0)
      expect(searchResult.items).toHaveLength(2)
      expect(searchResult.total).toBe(2)

      // Step 2: Update one project
      Api.patch.mockResolvedValueOnce({ id: 1, name: 'P1', priorityId: 3 })
      const updated = await updateApi({ id: 1, priorityId: 3 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/project/1',
        expect.objectContaining({ priorityId: 3 }),
        expect.any(Object)
      )
      expect(updated.id).toBe(1)

      // Step 3: Bulk update remaining
      Api.patch.mockResolvedValueOnce({
        successIds: [2],
        failerIds: {},
      })
      const bulkResult = await bulkUpdateApi([2], { priorityId: 3 })
      expect(bulkResult.failed).toEqual([])
      expect(successToast).toHaveBeenCalled()
    })
  })
})
