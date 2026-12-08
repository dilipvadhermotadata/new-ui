/**
 * Integration: Export Flow
 * Tests: Select columns → configure format/password → exportDataApi
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/utils/auth', () => ({ isLoggedIn: vi.fn(() => true), isPortalLogin: vi.fn(() => false) }))
vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((t) => t),
  transformTicketForDetail: vi.fn((t) => t),
  transformTicketForServer: vi.fn((t) => t),
  transformSolutionForServer: vi.fn((t) => t),
  transformTicketConversionForServer: vi.fn((t) => t),
}))
vi.mock('@/data/watcher', () => ({ transformWatcher: vi.fn((w) => w), transformWatcherForServer: vi.fn((w) => w) }))
vi.mock('@/data/audit', () => ({ transformTransition: vi.fn((t) => t) }))
vi.mock('@/data/qualification', () => ({ buildFlatQualificationStructure: vi.fn(), buildNameFilterQuery: vi.fn() }))
vi.mock('@/data/report', () => ({
  transformAvailableColumn: vi.fn((c) => ({ ...c, _transformed: true })),
  transformExportGridDataForServer: vi.fn((d) => ({ ...d, _exportTransformed: true })),
}))
vi.mock('@constants', () => ({ default: { REQUEST: 'request', CMDB: 'cmdb' } }))

import Api from '@api'
import { getExportAvailableColumnsApi, exportDataApi } from '../../ticket-api'

describe('Integration: Export Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('Step 1: Fetch available columns', () => {
    it('fetches columns for the module and transforms them', async () => {
      Api.get.mockResolvedValueOnce({
        exportColumns: [
          { name: 'Subject', key: 'subject' },
          { name: 'Status', key: 'statusId' },
        ],
      })
      const result = await getExportAvailableColumnsApi('request')
      expect(Api.get).toHaveBeenCalledWith(
        '/analytics/export/request/supporteddata',
        expect.any(Object)
      )
      expect(result.exportColumns).toHaveLength(2)
      expect(result.exportColumns[0]._transformed).toBe(true)
    })
  })

  describe('Step 2: Submit export with selected columns', () => {
    it('posts export data with format and columns', async () => {
      Api.post.mockResolvedValueOnce({})
      await exportDataApi({ model: 'request', exportFormat: 'excel' })
      expect(Api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.objectContaining({ _exportTransformed: true }),
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses custom message when provided', async () => {
      Api.post.mockResolvedValueOnce({})
      await exportDataApi({ model: 'request' }, 'Custom export message')
      expect(Api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.any(Object),
        expect.objectContaining({ message: 'Custom export message' }),
        expect.any(Object)
      )
    })
  })

  describe('Full export journey', () => {
    it('fetches columns → user selects → submits export', async () => {
      // Step 1: Fetch columns
      Api.get.mockResolvedValueOnce({
        exportColumns: [
          { name: 'Subject', key: 'subject' },
          { name: 'Status', key: 'statusId' },
          { name: 'Priority', key: 'priorityId' },
        ],
      })
      const columnsResult = await getExportAvailableColumnsApi('request')
      expect(columnsResult.exportColumns).toHaveLength(3)

      // Step 2: User selects subject + status, submits as CSV
      Api.post.mockResolvedValueOnce({})
      await exportDataApi({
        model: 'request',
        exportFormat: 'csv',
        columns: [
          { propKey: 'subject', orderNumber: 1 },
          { propKey: 'statusId', orderNumber: 2 },
        ],
      })
      expect(Api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.any(Object),
        expect.any(Object),
        expect.any(Object)
      )
    })
  })
})
