/**
 * Integration: Bulk Actions Flow
 * Tests: Select items → bulk update/delete/archive → handle success/errors
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((t) => t),
  transformTicketForDetail: vi.fn((t) => t),
  transformTicketForServer: vi.fn((t) => t),
  transformSolutionForServer: vi.fn((t) => t),
  transformTicketConversionForServer: vi.fn((t) => t),
}))
vi.mock('@/data/watcher', () => ({
  transformWatcher: vi.fn((w) => w),
  transformWatcherForServer: vi.fn((w) => w),
}))
vi.mock('@/data/audit', () => ({ transformTransition: vi.fn((t) => t) }))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn(),
  buildNameFilterQuery: vi.fn(),
}))
vi.mock('@/data/report', () => ({
  transformAvailableColumn: vi.fn((c) => c),
  transformExportGridDataForServer: vi.fn((d) => d),
}))
vi.mock('@constants', () => ({ default: { REQUEST: 'request', CMDB: 'cmdb' } }))

import Api from '@api'
import {
  bulkUpdateApi,
  bulkDeleteApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
} from '../../ticket-api'
import { successToast } from '@ui'

describe('Integration: Bulk Actions Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('Bulk Update', () => {
    it('sends objectIds and updateMap, shows success toast on success', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [1, 2, 3],
        failerIds: {},
      })
      const result = await bulkUpdateApi('request', [1, 2, 3], { statusId: 5 })
      expect(Api.patch).toHaveBeenCalledWith(
        '/request/bulk/update',
        expect.objectContaining({ objectIds: [1, 2, 3] }),
        { notify: false }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items with error messages on partial failure', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'Permission denied' }, 3: { userMessage: 'Locked' } },
      })
      const result = await bulkUpdateApi('request', [1, 2, 3], { statusId: 5 })
      expect(result.failed).toHaveLength(2)
      expect(result.failed[0]).toEqual({ id: 2, message: 'Permission denied' })
      expect(result.failed[1]).toEqual({ id: 3, message: 'Locked' })
    })

    it('does not show toast when all items fail', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'Error' } },
      })
      await bulkUpdateApi('request', [1], { statusId: 5 })
      expect(successToast).not.toHaveBeenCalled()
    })
  })

  describe('Bulk Delete (Archive)', () => {
    it('sends objectIds and shows success toast', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkDeleteApi('request', [1, 2])
      expect(Api.delete).toHaveBeenCalledWith('/request/bulk/delete', {
        data: { objectIds: [1, 2] },
      })
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items on partial failure', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [1],
        failerIds: { 2: { userMessage: 'Has children' } },
      })
      const result = await bulkDeleteApi('request', [1, 2])
      expect(result.failed).toEqual([{ id: 2, message: 'Has children' }])
    })
  })

  describe('Bulk Unarchive', () => {
    it('sends objectIds to unarchive endpoint and returns { failed: [] } on success', async () => {
      Api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUnarchiveApi('request', [1, 2])
      expect(Api.patch).toHaveBeenCalledWith('/request/bulk/unarchive', { objectIds: [1, 2] })
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      Api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'X' }, 2: { userMessage: 'Y' } },
      })
      const result = await bulkUnarchiveApi('request', [1, 2])
      expect(result.failed).toEqual([
        { id: 1, message: 'X' },
        { id: 2, message: 'Y' },
      ])
    })
  })

  describe('Bulk Permanent Delete', () => {
    it('sends objectIds to permanent delete endpoint and returns { failed: [] } on success', async () => {
      Api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkPermanentDeleteApi('request', [1, 2])
      expect(Api.delete).toHaveBeenCalledWith(
        '/request/bulk/permanentdelete',
        expect.objectContaining({
          data: { objectIds: [1, 2] },
        })
      )
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      Api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 1: { userMessage: 'X' }, 2: { userMessage: 'Y' } },
      })
      const result = await bulkPermanentDeleteApi('request', [1, 2])
      expect(result.failed).toEqual([
        { id: 1, message: 'X' },
        { id: 2, message: 'Y' },
      ])
    })
  })

  describe('Full bulk action journey', () => {
    it('bulk update → check errors → bulk delete remaining', async () => {
      // Step 1: Bulk update 3 items — 1 fails
      Api.patch.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: { 3: { userMessage: 'Cannot update' } },
      })
      const updateResult = await bulkUpdateApi('request', [1, 2, 3], { priorityId: 2 })
      expect(updateResult.failed).toHaveLength(1)
      expect(updateResult.failed[0].id).toBe(3)

      // Step 2: Bulk archive the successful ones
      Api.delete.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const deleteResult = await bulkDeleteApi('request', [1, 2])
      expect(deleteResult.failed).toEqual([])
      expect(successToast).toHaveBeenCalledTimes(2) // once for update, once for delete
    })
  })
})
