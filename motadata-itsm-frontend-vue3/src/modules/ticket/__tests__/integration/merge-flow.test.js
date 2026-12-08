/**
 * Integration: Merge Request Flow
 * Tests: Select tickets → pick primary/secondary → add notes → merge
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
vi.mock('@/data/report', () => ({ transformAvailableColumn: vi.fn((c) => c), transformExportGridDataForServer: vi.fn((d) => d) }))
vi.mock('@constants', () => ({ default: { REQUEST: 'request', CMDB: 'cmdb' } }))

import Api from '@api'
import { mergeRequestApi } from '../../ticket-api'
import { successToast } from '@ui'

describe('Integration: Merge Request Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('Step 1: Merge with primary and secondary tickets', () => {
    it('sends correct payload with primary, secondary IDs, and comments', async () => {
      Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      const result = await mergeRequestApi(1, [2, 3], 'Primary note', 'Secondary note', null)
      expect(Api.post).toHaveBeenCalledWith(
        'request/merge',
        {
          primaryTicketId: 1,
          mergeTicketIds: [2, 3],
          primaryComment: 'Primary note',
          secondaryComment: 'Secondary note',
        },
        { notify: false }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })
  })

  describe('Step 2: Merge with note attachments', () => {
    it('includes notes and attachments in payload', async () => {
      Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await mergeRequestApi(1, [2], 'p', 's', {
        notes: 'Resolution notes',
        noteAttachments: [{ id: 10, name: 'file.pdf' }],
      })
      expect(Api.post).toHaveBeenCalledWith(
        'request/merge',
        expect.objectContaining({
          notes: 'Resolution notes',
          noteAttachments: [{ id: 10, name: 'file.pdf' }],
        }),
        { notify: false }
      )
    })

    it('does not include empty noteAttachments array', async () => {
      Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await mergeRequestApi(1, [2], 'p', 's', { notes: 'notes', noteAttachments: [] })
      const payload = Api.post.mock.calls[0][1]
      expect(payload.noteAttachments).toBeUndefined()
    })
  })

  describe('Error handling', () => {
    it('returns failed items when merge partially fails', async () => {
      Api.post.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 2: { userMessage: 'Already merged' } },
      })
      const result = await mergeRequestApi(1, [2], 'p', 's', null)
      expect(result.failed).toEqual([{ id: 2, message: 'Already merged' }])
    })
  })

  describe('Full merge journey', () => {
    it('select primary → add secondaries → add notes → merge → verify', async () => {
      // User selects ticket 1 as primary, tickets 2 and 3 as secondary
      const primaryId = 1
      const secondaryIds = [2, 3]

      // User adds notes
      const primaryNote = 'This is the primary ticket'
      const secondaryNote = 'These tickets are duplicates'
      const noteData = { notes: 'Merged due to duplicate reports' }

      // Execute merge
      Api.post.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      const result = await mergeRequestApi(primaryId, secondaryIds, primaryNote, secondaryNote, noteData)

      // Verify
      expect(result.failed).toEqual([])
      expect(successToast).toHaveBeenCalled()
      expect(Api.post).toHaveBeenCalledWith(
        'request/merge',
        expect.objectContaining({
          primaryTicketId: 1,
          mergeTicketIds: [2, 3],
          primaryComment: primaryNote,
          secondaryComment: secondaryNote,
          notes: 'Merged due to duplicate reports',
        }),
        { notify: false }
      )
    })
  })
})
