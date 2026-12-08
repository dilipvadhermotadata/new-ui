import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['request', 'problem', 'change', 'release', 'asset'],
  })),
}))

const mockFetchStatusesApi = vi.fn().mockResolvedValue([])
vi.mock('../api.js', () => ({
  fetchStatusesApi: (...args) => mockFetchStatusesApi(...args),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { useLicenseStore } from '@state/license/licenseStore'

describe('useStatusStore', () => {
  let useStatusStore

  beforeEach(async () => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    isPortalLogin.mockReturnValue(false)
    mockFetchStatusesApi.mockResolvedValue([])
    useLicenseStore.mockReturnValue({
      availableModules: ['request', 'problem', 'change', 'release', 'asset'],
    })

    const pinia = createPinia()
    setActivePinia(pinia)
    const mod = await import('../statusStore.js')
    useStatusStore = mod.useStatusStore
  })

  // ── Initial State ──

  describe('initial state', () => {
    it('has empty statuses object', () => {
      const store = useStatusStore()
      expect(store.statuses).toEqual({})
    })
  })

  describe('fetch while a request is already in flight', () => {
    it('shares it between concurrent callers', async () => {
      const store = useStatusStore()
      await Promise.all([store.fetch('asset'), store.fetch('asset'), store.fetch('asset')])
      expect(mockFetchStatusesApi).toHaveBeenCalledTimes(1)
    })

    it('does not share a forced refetch', async () => {
      const store = useStatusStore()
      await Promise.all([store.fetch('asset'), store.fetch('asset', { force: true })])
      expect(mockFetchStatusesApi).toHaveBeenCalledTimes(2)
    })

    it('keeps a replacement request shareable when a pre-destroy request settles first', async () => {
      const store = useStatusStore()
      let resolveBefore
      let resolveReplacement
      mockFetchStatusesApi
        .mockImplementationOnce(() => new Promise((r) => (resolveBefore = r)))
        .mockImplementationOnce(() => new Promise((r) => (resolveReplacement = r)))

      const before = store.fetch('asset')
      store.destroy()
      const replacement = store.fetch('asset')

      resolveBefore([])
      await before

      const late = store.fetch('asset')
      expect(mockFetchStatusesApi).toHaveBeenCalledTimes(2)

      resolveReplacement([])
      await Promise.all([replacement, late])
    })
  })

  // ── Getters ──

  describe('getStatusesByModule', () => {
    it('returns empty array when no statuses for module', () => {
      const store = useStatusStore()
      expect(store.getStatusesByModule('request')).toEqual([])
    })

    it('formats statuses correctly with color, key, text, id, name', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 1,
          name: 'Open',
          color: '#ff0000',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
          stage: null,
          supportPortalStatusName: 'My Request Open',
        },
      ]
      const result = store.getStatusesByModule('request')
      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({
        color: '#ff0000',
        key: 1,
        text: 'Open',
        id: 1,
        name: 'Open',
        systemName: 'open',
        archived: false,
        default: true,
        runSla: true,
      })
    })

    it('uses supportPortalStatusName for request module when portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 1,
          name: 'Open',
          color: '#ff0000',
          systemName: 'open',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
          supportPortalStatusName: 'Portal Open Status',
        },
      ]
      const result = store.getStatusesByModule('request')
      expect(result[0].text).toBe('Portal Open Status')
    })

    it('uses name for non-request modules even when portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const store = useStatusStore()
      store.statuses['problem'] = [
        {
          id: 2,
          name: 'Investigating',
          color: '#blue',
          systemName: 'investigating',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
          supportPortalStatusName: 'Portal Investigating',
        },
      ]
      const result = store.getStatusesByModule('problem')
      expect(result[0].text).toBe('Investigating')
    })

    it('returns multiple statuses correctly', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [
        {
          id: 1,
          name: 'Open',
          color: '#green',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
          stage: null,
        },
        {
          id: 2,
          name: 'Closed',
          color: '#gray',
          systemName: 'closed',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
      ]
      const result = store.getStatusesByModule('problem')
      expect(result).toHaveLength(2)
    })

    it('includes stage property in the mapped result', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'Planning',
          color: '#blue',
          systemName: 'planning',
          archived: false,
          default: false,
          runSla: false,
          stage: 'planning',
        },
      ]
      const result = store.getStatusesByModule('change')
      expect(result[0].stage).toBe('planning')
    })

    it('uses name (not supportPortalStatusName) for change module when portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'Change Open',
          color: '#blue',
          systemName: 'open',
          archived: false,
          default: false,
          runSla: false,
          stage: 'submitted',
          supportPortalStatusName: 'Portal Change Open',
        },
      ]
      const result = store.getStatusesByModule('change')
      expect(result[0].text).toBe('Change Open')
    })

    it('uses name (not supportPortalStatusName) for asset module when portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const store = useStatusStore()
      store.statuses['asset'] = [
        {
          id: 1,
          name: 'In Use',
          color: '#green',
          systemName: 'in_use',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
          supportPortalStatusName: 'Portal In Use',
        },
      ]
      const result = store.getStatusesByModule('asset')
      expect(result[0].text).toBe('In Use')
    })
  })

  describe('getChangeStatus', () => {
    it('returns empty array when no change statuses', () => {
      const store = useStatusStore()
      expect(store.getChangeStatus).toEqual([])
    })

    it('groups statuses by stage in the correct order', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'Approval Pending',
          color: '#yellow',
          systemName: 'approval_pending',
          archived: false,
          default: false,
          runSla: false,
          stage: 'approval',
        },
        {
          id: 2,
          name: 'Planning Started',
          color: '#blue',
          systemName: 'planning_started',
          archived: false,
          default: false,
          runSla: false,
          stage: 'planning',
        },
        {
          id: 3,
          name: 'Submitted',
          color: '#gray',
          systemName: 'submitted',
          archived: false,
          default: true,
          runSla: true,
          stage: 'submitted',
        },
      ]

      const result = store.getChangeStatus
      // Order: submitted, planning, approval
      expect(result[0].stage).toBe('submitted')
      expect(result[1].stage).toBe('planning')
      expect(result[2].stage).toBe('approval')
    })

    it('formats text as "stage: name"', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'In Review',
          color: '#yellow',
          systemName: 'in_review',
          archived: false,
          default: false,
          runSla: false,
          stage: 'review',
        },
      ]
      const result = store.getChangeStatus
      // __tc(stage) returns stage key as-is in mock
      expect(result[0].text).toContain('In Review')
      expect(result[0].text).toContain('review')
    })

    it('omits statuses with unknown stages', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'Unknown Stage Status',
          color: '#red',
          systemName: 'unknown',
          archived: false,
          default: false,
          runSla: false,
          stage: 'nonexistent_stage',
        },
        {
          id: 2,
          name: 'Close Status',
          color: '#gray',
          systemName: 'closed',
          archived: false,
          default: false,
          runSla: false,
          stage: 'close',
        },
      ]
      const result = store.getChangeStatus
      // Only the known 'close' stage should appear
      expect(result).toHaveLength(1)
      expect(result[0].stage).toBe('close')
    })

    it('orders all six change stages correctly (submitted, planning, approval, implementation, review, close)', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 6,
          name: 'Closed',
          color: '#gray',
          systemName: 'closed',
          archived: false,
          default: false,
          runSla: false,
          stage: 'close',
        },
        {
          id: 5,
          name: 'Review Done',
          color: '#purple',
          systemName: 'review_done',
          archived: false,
          default: false,
          runSla: false,
          stage: 'review',
        },
        {
          id: 4,
          name: 'Implementing',
          color: '#orange',
          systemName: 'implementing',
          archived: false,
          default: false,
          runSla: false,
          stage: 'implementation',
        },
        {
          id: 3,
          name: 'Approved',
          color: '#green',
          systemName: 'approved',
          archived: false,
          default: false,
          runSla: false,
          stage: 'approval',
        },
        {
          id: 2,
          name: 'In Planning',
          color: '#blue',
          systemName: 'in_planning',
          archived: false,
          default: false,
          runSla: false,
          stage: 'planning',
        },
        {
          id: 1,
          name: 'New',
          color: '#red',
          systemName: 'new',
          archived: false,
          default: true,
          runSla: true,
          stage: 'submitted',
        },
      ]
      const result = store.getChangeStatus
      expect(result).toHaveLength(6)
      expect(result.map((s) => s.stage)).toEqual([
        'submitted',
        'planning',
        'approval',
        'implementation',
        'review',
        'close',
      ])
    })

    it('groups multiple statuses within the same stage together', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'Approval Pending',
          color: '#yellow',
          systemName: 'approval_pending',
          archived: false,
          default: false,
          runSla: false,
          stage: 'approval',
        },
        {
          id: 2,
          name: 'Approved',
          color: '#green',
          systemName: 'approved',
          archived: false,
          default: false,
          runSla: false,
          stage: 'approval',
        },
        {
          id: 3,
          name: 'New',
          color: '#gray',
          systemName: 'new',
          archived: false,
          default: true,
          runSla: true,
          stage: 'submitted',
        },
      ]
      const result = store.getChangeStatus
      expect(result).toHaveLength(3)
      // submitted first, then both approval statuses
      expect(result[0].stage).toBe('submitted')
      expect(result[1].stage).toBe('approval')
      expect(result[2].stage).toBe('approval')
      expect(result[1].id).toBe(1)
      expect(result[2].id).toBe(2)
    })

    it('handles status with empty string stage as no stage (text starts with ": ")', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'No Stage',
          color: '#gray',
          systemName: 'no_stage',
          archived: false,
          default: false,
          runSla: false,
          stage: '',
        },
      ]
      const result = store.getChangeStatus
      // Empty string stage won't match any orderedStages entry, so it's omitted
      expect(result).toHaveLength(0)
    })

    it('preserves all mapped properties on each status', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 10,
          name: 'Submitted',
          color: '#abc',
          systemName: 'submitted_sys',
          archived: true,
          default: true,
          runSla: false,
          stage: 'submitted',
        },
      ]
      const result = store.getChangeStatus
      expect(result[0]).toMatchObject({
        id: 10,
        key: 10,
        name: 'Submitted',
        color: '#abc',
        systemName: 'submitted_sys',
        archived: true,
        default: true,
        runSla: false,
        stage: 'submitted',
      })
    })
  })

  describe('getReleaseStatus', () => {
    it('returns empty array when no release statuses', () => {
      const store = useStatusStore()
      expect(store.getReleaseStatus).toEqual([])
    })

    it('orders by release-specific stages', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        {
          id: 1,
          name: 'Build Status',
          color: '#blue',
          systemName: 'build',
          archived: false,
          default: false,
          runSla: false,
          stage: 'build',
        },
        {
          id: 2,
          name: 'Planning Status',
          color: '#green',
          systemName: 'planning',
          archived: false,
          default: false,
          runSla: false,
          stage: 'planning',
        },
      ]
      const result = store.getReleaseStatus
      // planning comes before build in releaseOrderedStages
      expect(result[0].stage).toBe('planning')
      expect(result[1].stage).toBe('build')
    })

    it('orders all eight release stages correctly', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        {
          id: 8,
          name: 'Closed',
          color: '#gray',
          systemName: 'closed',
          archived: false,
          default: false,
          runSla: false,
          stage: 'close',
        },
        {
          id: 7,
          name: 'Reviewing',
          color: '#purple',
          systemName: 'reviewing',
          archived: false,
          default: false,
          runSla: false,
          stage: 'review',
        },
        {
          id: 6,
          name: 'Deploying',
          color: '#orange',
          systemName: 'deploying',
          archived: false,
          default: false,
          runSla: false,
          stage: 'deployment',
        },
        {
          id: 5,
          name: 'Testing',
          color: '#cyan',
          systemName: 'testing',
          archived: false,
          default: false,
          runSla: false,
          stage: 'testing',
        },
        {
          id: 4,
          name: 'Building',
          color: '#blue',
          systemName: 'building',
          archived: false,
          default: false,
          runSla: false,
          stage: 'build',
        },
        {
          id: 3,
          name: 'Approved',
          color: '#green',
          systemName: 'approved',
          archived: false,
          default: false,
          runSla: false,
          stage: 'approval',
        },
        {
          id: 2,
          name: 'In Planning',
          color: '#yellow',
          systemName: 'in_planning',
          archived: false,
          default: false,
          runSla: false,
          stage: 'planning',
        },
        {
          id: 1,
          name: 'New',
          color: '#red',
          systemName: 'new',
          archived: false,
          default: true,
          runSla: true,
          stage: 'submitted',
        },
      ]
      const result = store.getReleaseStatus
      expect(result).toHaveLength(8)
      expect(result.map((s) => s.stage)).toEqual([
        'submitted',
        'planning',
        'approval',
        'build',
        'testing',
        'deployment',
        'review',
        'close',
      ])
    })

    it('formats text as "stage: name" using __tc translator', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        {
          id: 1,
          name: 'Building',
          color: '#blue',
          systemName: 'building',
          archived: false,
          default: false,
          runSla: false,
          stage: 'build',
        },
      ]
      const result = store.getReleaseStatus
      expect(result[0].text).toBe('build: Building')
    })

    it('handles status with null stage (text starts with ": ")', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        {
          id: 1,
          name: 'Orphan',
          color: '#red',
          systemName: 'orphan',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
      ]
      const result = store.getReleaseStatus
      // null stage won't match any releaseOrderedStages entry, so it's omitted
      expect(result).toHaveLength(0)
    })

    it('omits statuses with stages not in releaseOrderedStages', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        {
          id: 1,
          name: 'Unknown',
          color: '#red',
          systemName: 'unknown',
          archived: false,
          default: false,
          runSla: false,
          stage: 'implementation',
        },
        {
          id: 2,
          name: 'Valid',
          color: '#green',
          systemName: 'valid',
          archived: false,
          default: false,
          runSla: false,
          stage: 'build',
        },
      ]
      const result = store.getReleaseStatus
      expect(result).toHaveLength(1)
      expect(result[0].stage).toBe('build')
    })

    it('groups multiple statuses within the same release stage together', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        {
          id: 1,
          name: 'Testing A',
          color: '#cyan',
          systemName: 'testing_a',
          archived: false,
          default: false,
          runSla: false,
          stage: 'testing',
        },
        {
          id: 2,
          name: 'Testing B',
          color: '#teal',
          systemName: 'testing_b',
          archived: false,
          default: false,
          runSla: false,
          stage: 'testing',
        },
        {
          id: 3,
          name: 'New',
          color: '#red',
          systemName: 'new',
          archived: false,
          default: true,
          runSla: true,
          stage: 'submitted',
        },
      ]
      const result = store.getReleaseStatus
      expect(result).toHaveLength(3)
      expect(result[0].stage).toBe('submitted')
      expect(result[1].stage).toBe('testing')
      expect(result[2].stage).toBe('testing')
    })
  })

  describe('getAssetMovementStatus', () => {
    it('returns empty array when no asset_movement statuses', () => {
      const store = useStatusStore()
      expect(store.getAssetMovementStatus).toEqual([])
    })

    it('puts statuses without stage first', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        {
          id: 1,
          name: 'Stage Status',
          color: '#blue',
          systemName: 'stage_status',
          archived: false,
          default: false,
          runSla: false,
          stage: 'complete',
        },
        {
          id: 2,
          name: 'No Stage Status',
          color: '#red',
          systemName: 'no_stage',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
      ]
      const result = store.getAssetMovementStatus
      expect(result[0].stage).toBeNull()
    })

    it('orders staged statuses by assetMovementOrderedStages after stageless ones', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        {
          id: 1,
          name: 'Complete',
          color: '#green',
          systemName: 'complete',
          archived: false,
          default: false,
          runSla: false,
          stage: 'complete',
        },
        {
          id: 2,
          name: 'No Stage',
          color: '#gray',
          systemName: 'no_stage',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
        {
          id: 3,
          name: 'Request Transfer',
          color: '#blue',
          systemName: 'req_transfer',
          archived: false,
          default: false,
          runSla: false,
          stage: 'request_transfer',
        },
        {
          id: 4,
          name: 'Receive Return',
          color: '#orange',
          systemName: 'receive_return',
          archived: false,
          default: false,
          runSla: false,
          stage: 'receive_return',
        },
      ]
      const result = store.getAssetMovementStatus
      expect(result).toHaveLength(4)
      // No-stage first
      expect(result[0].stage).toBeNull()
      // Then ordered stages: request_transfer, receive_return, complete
      expect(result[1].stage).toBe('request_transfer')
      expect(result[2].stage).toBe('receive_return')
      expect(result[3].stage).toBe('complete')
    })

    it('orders all nine asset movement stages correctly', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        {
          id: 9,
          name: 'Complete',
          color: '#green',
          systemName: 'complete',
          archived: false,
          default: false,
          runSla: false,
          stage: 'complete',
        },
        {
          id: 8,
          name: 'Receive Return',
          color: '#orange',
          systemName: 'receive_return',
          archived: false,
          default: false,
          runSla: false,
          stage: 'receive_return',
        },
        {
          id: 7,
          name: 'Initiate Return',
          color: '#yellow',
          systemName: 'initiate_return',
          archived: false,
          default: false,
          runSla: false,
          stage: 'initiate_return',
        },
        {
          id: 6,
          name: 'Return Approval',
          color: '#purple',
          systemName: 'return_approval',
          archived: false,
          default: false,
          runSla: false,
          stage: 'return_approval',
        },
        {
          id: 5,
          name: 'Request Return',
          color: '#cyan',
          systemName: 'request_return',
          archived: false,
          default: false,
          runSla: false,
          stage: 'request_return',
        },
        {
          id: 4,
          name: 'Receive Transfer',
          color: '#teal',
          systemName: 'receive_transfer',
          archived: false,
          default: false,
          runSla: false,
          stage: 'receive_transfer',
        },
        {
          id: 3,
          name: 'Initiate Transfer',
          color: '#blue',
          systemName: 'initiate_transfer',
          archived: false,
          default: false,
          runSla: false,
          stage: 'initiate_transfer',
        },
        {
          id: 2,
          name: 'Transfer Approval',
          color: '#red',
          systemName: 'transfer_approval',
          archived: false,
          default: false,
          runSla: false,
          stage: 'transfer_approval',
        },
        {
          id: 1,
          name: 'Request Transfer',
          color: '#pink',
          systemName: 'request_transfer',
          archived: false,
          default: true,
          runSla: true,
          stage: 'request_transfer',
        },
      ]
      const result = store.getAssetMovementStatus
      expect(result).toHaveLength(9)
      expect(result.map((s) => s.stage)).toEqual([
        'request_transfer',
        'transfer_approval',
        'initiate_transfer',
        'receive_transfer',
        'request_return',
        'return_approval',
        'initiate_return',
        'receive_return',
        'complete',
      ])
    })

    it('formats text with "stage:" prefix for staged statuses', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        {
          id: 1,
          name: 'Transfer',
          color: '#blue',
          systemName: 'transfer',
          archived: false,
          default: false,
          runSla: false,
          stage: 'request_transfer',
        },
      ]
      const result = store.getAssetMovementStatus
      // Format: `${__tc(stage)}:` space `${name}` => "request_transfer: Transfer"
      expect(result[0].text).toBe('request_transfer: Transfer')
    })

    it('formats text without stage prefix for stageless statuses', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        {
          id: 1,
          name: 'Draft',
          color: '#gray',
          systemName: 'draft',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
      ]
      const result = store.getAssetMovementStatus
      // No stage => text is just " Draft" (leading space from template)
      expect(result[0].text).toBe(' Draft')
    })

    it('places multiple stageless statuses before staged ones', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        {
          id: 1,
          name: 'Complete',
          color: '#green',
          systemName: 'complete',
          archived: false,
          default: false,
          runSla: false,
          stage: 'complete',
        },
        {
          id: 2,
          name: 'Draft A',
          color: '#gray',
          systemName: 'draft_a',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
        {
          id: 3,
          name: 'Draft B',
          color: '#lightgray',
          systemName: 'draft_b',
          archived: false,
          default: false,
          runSla: false,
          stage: undefined,
        },
      ]
      const result = store.getAssetMovementStatus
      expect(result).toHaveLength(3)
      expect(result[0].id).toBe(2)
      expect(result[1].id).toBe(3)
      expect(result[2].stage).toBe('complete')
    })
  })

  describe('getRequestStatus', () => {
    it('returns empty array when no request statuses', () => {
      const store = useStatusStore()
      expect(store.getRequestStatus).toEqual([])
    })

    it('returns mapped request statuses', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 1,
          name: 'Open',
          color: '#green',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
          supportPortalStatusName: 'Portal Open',
        },
      ]
      const result = store.getRequestStatus
      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({ id: 1, name: 'Open', key: 1 })
    })

    it('uses supportPortalStatusName when portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 1,
          name: 'Open',
          color: '#green',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
          supportPortalStatusName: 'Portal Open',
        },
      ]
      const result = store.getRequestStatus
      expect(result[0].text).toBe('Portal Open')
    })

    it('uses name when not portal login', () => {
      isPortalLogin.mockReturnValue(false)
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 1,
          name: 'Open',
          color: '#green',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
          supportPortalStatusName: 'Portal Open',
        },
      ]
      const result = store.getRequestStatus
      expect(result[0].text).toBe('Open')
    })

    it('maps all expected properties', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 5,
          name: 'In Progress',
          color: '#orange',
          systemName: 'in_progress',
          archived: true,
          default: false,
          runSla: true,
          supportPortalStatusName: 'Portal In Progress',
        },
      ]
      const result = store.getRequestStatus
      expect(result[0]).toMatchObject({
        color: '#orange',
        key: 5,
        text: 'In Progress',
        systemName: 'in_progress',
        archived: true,
        default: false,
        runSla: true,
        id: 5,
        name: 'In Progress',
      })
    })
  })

  describe('getProblemStatus', () => {
    it('returns empty array when no problem statuses', () => {
      const store = useStatusStore()
      expect(store.getProblemStatus).toEqual([])
    })

    it('returns mapped problem statuses with name as text', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [
        {
          id: 1,
          name: 'Open',
          color: '#green',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
          supportPortalStatusName: 'Portal Open',
        },
        {
          id: 2,
          name: 'Investigating',
          color: '#blue',
          systemName: 'investigating',
          archived: false,
          default: false,
          runSla: false,
          supportPortalStatusName: 'Portal Investigating',
        },
      ]
      const result = store.getProblemStatus
      expect(result).toHaveLength(2)
      expect(result[0].text).toBe('Open')
      expect(result[1].text).toBe('Investigating')
    })

    it('uses name (not supportPortalStatusName) even when portal login since problem is not request', () => {
      isPortalLogin.mockReturnValue(true)
      const store = useStatusStore()
      store.statuses['problem'] = [
        {
          id: 1,
          name: 'Open',
          color: '#green',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
          supportPortalStatusName: 'Portal Open',
        },
      ]
      const result = store.getProblemStatus
      // Constants.PROBLEM !== Constants.REQUEST, so name is used
      expect(result[0].text).toBe('Open')
    })
  })

  describe('getAssetStatus', () => {
    it('returns empty array when no asset statuses', () => {
      const store = useStatusStore()
      expect(store.getAssetStatus).toEqual([])
    })

    it('returns mapped asset statuses with name as text', () => {
      const store = useStatusStore()
      store.statuses['asset'] = [
        {
          id: 1,
          name: 'In Use',
          color: '#green',
          systemName: 'in_use',
          archived: false,
          default: true,
          runSla: false,
        },
        {
          id: 2,
          name: 'Retired',
          color: '#gray',
          systemName: 'retired',
          archived: false,
          default: false,
          runSla: false,
        },
      ]
      const result = store.getAssetStatus
      expect(result).toHaveLength(2)
      expect(result[0]).toMatchObject({ id: 1, text: 'In Use', key: 1 })
      expect(result[1]).toMatchObject({ id: 2, text: 'Retired', key: 2 })
    })
  })

  describe('getCmdbStatus', () => {
    it('returns empty array when no cmdb statuses', () => {
      const store = useStatusStore()
      expect(store.getCmdbStatus).toEqual([])
    })

    it('returns mapped cmdb statuses with name as text', () => {
      const store = useStatusStore()
      store.statuses['cmdb'] = [
        {
          id: 1,
          name: 'Active',
          color: '#green',
          systemName: 'active',
          archived: false,
          default: true,
          runSla: false,
        },
      ]
      const result = store.getCmdbStatus
      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({
        id: 1,
        text: 'Active',
        key: 1,
        name: 'Active',
        systemName: 'active',
      })
    })
  })

  describe('getPurchaseStatus', () => {
    it('returns empty array when no purchase statuses', () => {
      const store = useStatusStore()
      expect(store.getPurchaseStatus).toEqual([])
    })

    it('returns mapped purchase statuses with name as text', () => {
      const store = useStatusStore()
      store.statuses['purchase'] = [
        {
          id: 1,
          name: 'Pending Approval',
          color: '#yellow',
          systemName: 'pending_approval',
          archived: false,
          default: true,
          runSla: false,
        },
        {
          id: 2,
          name: 'Approved',
          color: '#green',
          systemName: 'approved',
          archived: false,
          default: false,
          runSla: false,
        },
      ]
      const result = store.getPurchaseStatus
      expect(result).toHaveLength(2)
      expect(result[0].text).toBe('Pending Approval')
      expect(result[1].text).toBe('Approved')
    })
  })

  describe('getTaskStatus', () => {
    it('returns empty array when no task statuses', () => {
      const store = useStatusStore()
      expect(store.getTaskStatus).toEqual([])
    })

    it('returns mapped task statuses with name as text', () => {
      const store = useStatusStore()
      store.statuses['task'] = [
        {
          id: 1,
          name: 'Open',
          color: '#green',
          systemName: 'open',
          archived: false,
          default: true,
          runSla: true,
        },
        {
          id: 2,
          name: 'In Progress',
          color: '#blue',
          systemName: 'in_progress',
          archived: false,
          default: false,
          runSla: true,
        },
        {
          id: 3,
          name: 'Closed',
          color: '#gray',
          systemName: 'closed',
          archived: false,
          default: false,
          runSla: false,
        },
      ]
      const result = store.getTaskStatus
      expect(result).toHaveLength(3)
      expect(result[0]).toMatchObject({ id: 1, text: 'Open', key: 1 })
      expect(result[1]).toMatchObject({ id: 2, text: 'In Progress', key: 2 })
      expect(result[2]).toMatchObject({ id: 3, text: 'Closed', key: 3 })
    })

    it('maps all expected properties for task status', () => {
      const store = useStatusStore()
      store.statuses['task'] = [
        {
          id: 10,
          name: 'Completed',
          color: '#gray',
          systemName: 'completed',
          archived: true,
          default: false,
          runSla: false,
        },
      ]
      const result = store.getTaskStatus
      expect(result[0]).toMatchObject({
        color: '#gray',
        key: 10,
        text: 'Completed',
        systemName: 'completed',
        archived: true,
        default: false,
        runSla: false,
        id: 10,
        name: 'Completed',
      })
    })
  })

  // ── Actions ──

  describe('fetch', () => {
    it('calls fetchStatusesApi and stores result for available module', async () => {
      const mockData = [
        {
          id: 1,
          name: 'Open',
          systemName: 'open',
          color: '#green',
          archived: false,
          default: true,
          runSla: true,
        },
      ]
      mockFetchStatusesApi.mockResolvedValueOnce(mockData)

      const store = useStatusStore()
      const result = await store.fetch('request')

      expect(mockFetchStatusesApi).toHaveBeenCalledWith('request', true, {})
      expect(result).toEqual(mockData)
      expect(store.statuses['request']).toEqual(mockData)
    })

    it('fetches asset_movement when asset is available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['asset'],
      })
      mockFetchStatusesApi.mockResolvedValue([])
      const store = useStatusStore()
      await store.fetch('asset_movement')
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('asset_movement', true, {})
    })

    it('returns empty array for module not in available modules', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      const store = useStatusStore()
      const result = await store.fetch('problem')
      expect(result).toEqual([])
      expect(mockFetchStatusesApi).not.toHaveBeenCalled()
    })

    it('always allows fetching task module', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetch('task')
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('task', true, {})
    })

    it('returns empty array and does not throw on API error', async () => {
      mockFetchStatusesApi.mockRejectedValueOnce(new Error('API Error'))
      const store = useStatusStore()
      const result = await store.fetch('request')
      expect(result).toEqual([])
    })

    it('passes extra params to the API call', async () => {
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetch('request', { someParam: 'value' })
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('request', true, { someParam: 'value' })
    })

    it('does not allow fetching asset_movement when asset is NOT in available modules', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'problem'],
      })
      const store = useStatusStore()
      const result = await store.fetch('asset_movement')
      expect(result).toEqual([])
      expect(mockFetchStatusesApi).not.toHaveBeenCalled()
    })

    it('freezes the stored status data after fetch', async () => {
      const mockData = [
        {
          id: 1,
          name: 'Open',
          systemName: 'open',
          color: '#green',
          archived: false,
          default: true,
          runSla: true,
        },
      ]
      mockFetchStatusesApi.mockResolvedValueOnce(mockData)

      const store = useStatusStore()
      await store.fetch('request')

      expect(Object.isFrozen(store.statuses['request'])).toBe(true)
    })
  })

  describe('init', () => {
    it('fetches statuses for all available modules when logged in', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'problem'],
      })
      mockFetchStatusesApi.mockResolvedValue([])

      const store = useStatusStore()
      await store.init()

      // Should fetch: request, problem, task (always), + no asset so no asset_movement
      const calledModules = mockFetchStatusesApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('request')
      expect(calledModules).toContain('problem')
      expect(calledModules).toContain('task')
    })

    it('does not fetch when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      const store = useStatusStore()
      await store.init()
      expect(mockFetchStatusesApi).not.toHaveBeenCalled()
    })

    it('fetches asset_movement when asset is in available modules', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'asset'],
      })
      mockFetchStatusesApi.mockResolvedValue([])

      const store = useStatusStore()
      await store.init()

      const calledModules = mockFetchStatusesApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('asset_movement')
    })

    it('does NOT include asset_movement when asset is NOT available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'problem', 'change'],
      })
      mockFetchStatusesApi.mockResolvedValue([])

      const store = useStatusStore()
      await store.init()

      const calledModules = mockFetchStatusesApi.mock.calls.map((c) => c[0])
      expect(calledModules).not.toContain('asset_movement')
    })

    it('always includes task in the fetch list', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['change'],
      })
      mockFetchStatusesApi.mockResolvedValue([])

      const store = useStatusStore()
      await store.init()

      const calledModules = mockFetchStatusesApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('task')
      expect(calledModules).toContain('change')
      expect(calledModules).toHaveLength(2)
    })

    it('fetches all modules including asset and asset_movement when asset is available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'problem', 'change', 'release', 'asset'],
      })
      mockFetchStatusesApi.mockResolvedValue([])

      const store = useStatusStore()
      await store.init()

      const calledModules = mockFetchStatusesApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('request')
      expect(calledModules).toContain('problem')
      expect(calledModules).toContain('change')
      expect(calledModules).toContain('release')
      expect(calledModules).toContain('asset')
      expect(calledModules).toContain('asset_movement')
      expect(calledModules).toContain('task')
      expect(calledModules).toHaveLength(7)
    })
  })

  describe('destroy', () => {
    it('clears all statuses', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open' }]
      store.statuses['problem'] = [{ id: 2, name: 'Investigating' }]

      store.destroy()

      expect(store.statuses).toEqual({})
    })
  })

  describe('findStatus', () => {
    it('finds status by systemName (case-insensitive)', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        { id: 1, name: 'Open', systemName: 'open' },
        { id: 2, name: 'Closed', systemName: 'closed' },
      ]
      const result = store.findStatus('request', 'OPEN')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('returns undefined when systemName not found', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findStatus('request', 'nonexistent')
      expect(result).toBeUndefined()
    })

    it('returns undefined for empty module', () => {
      const store = useStatusStore()
      const result = store.findStatus('request', 'open')
      expect(result).toBeUndefined()
    })

    it('filters by changeStage when provided', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        { id: 1, name: 'Approval', systemName: 'pending', stage: 'approval' },
        { id: 2, name: 'Planning', systemName: 'pending', stage: 'planning' },
      ]
      const result = store.findStatus('change', 'pending', 'approval')
      expect(result.id).toBe(1)
      expect(result.stage).toBe('approval')
    })

    it('case-insensitive stage matching', () => {
      const store = useStatusStore()
      store.statuses['change'] = [{ id: 1, name: 'Status', systemName: 'open', stage: 'Approval' }]
      const result = store.findStatus('change', 'open', 'approval')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('handles null systemName gracefully', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        { id: 1, name: 'Open', systemName: null },
        { id: 2, name: 'Closed', systemName: 'closed' },
      ]
      const result = store.findStatus('request', 'closed')
      expect(result).toBeDefined()
      expect(result.id).toBe(2)
    })

    it('handles null statusName parameter gracefully', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findStatus('request', null)
      // (null || '').toLowerCase() === (null || '').toLowerCase() => '' === '' => true for first match with no stage filter
      // Actually: it would match any status with null/empty systemName
      // But 'open'.toLowerCase() !== ''.toLowerCase(), so no match
      expect(result).toBeUndefined()
    })

    it('ignores changeStage filter when not provided (matches any stage)', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        { id: 1, name: 'Pending', systemName: 'pending', stage: 'approval' },
      ]
      const result = store.findStatus('change', 'pending')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('handles null stage on status when changeStage filter is provided', () => {
      const store = useStatusStore()
      store.statuses['change'] = [{ id: 1, name: 'Open', systemName: 'open', stage: null }]
      // (null || '').toLowerCase() === 'approval'.toLowerCase() => '' === 'approval' => false
      const result = store.findStatus('change', 'open', 'approval')
      expect(result).toBeUndefined()
    })
  })

  describe('findStatusFromId', () => {
    it('finds status by id', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        { id: 1, name: 'Open', systemName: 'open' },
        { id: 2, name: 'Closed', systemName: 'closed' },
      ]
      const result = store.findStatusFromId('request', 2)
      expect(result).toBeDefined()
      expect(result.name).toBe('Closed')
    })

    it('returns undefined when id not found', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findStatusFromId('request', 999)
      expect(result).toBeUndefined()
    })

    it('returns undefined for empty module', () => {
      const store = useStatusStore()
      const result = store.findStatusFromId('problem', 1)
      expect(result).toBeUndefined()
    })

    it('returns undefined for non-existent module', () => {
      const store = useStatusStore()
      const result = store.findStatusFromId('nonexistent_module', 1)
      expect(result).toBeUndefined()
    })

    it('finds status by id from multiple statuses', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [
        { id: 10, name: 'Open', systemName: 'open' },
        { id: 20, name: 'Investigating', systemName: 'investigating' },
        { id: 30, name: 'Closed', systemName: 'closed' },
      ]
      const result = store.findStatusFromId('problem', 20)
      expect(result).toBeDefined()
      expect(result.name).toBe('Investigating')
    })
  })

  // ── Convenience methods ──

  describe('convenience fetch methods', () => {
    it('fetchRequestStatus calls fetch with request module', async () => {
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchRequestStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('request', true, {})
    })

    it('fetchProblemStatus calls fetch with problem module', async () => {
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchProblemStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('problem', true, {})
    })

    it('fetchTaskStatus calls fetch with task module', async () => {
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchTaskStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('task', true, {})
    })

    it('fetchChangeStatus calls fetch with change module', async () => {
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchChangeStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('change', true, {})
    })

    it('fetchReleaseStatus calls fetch with release module', async () => {
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchReleaseStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('release', true, {})
    })

    it('fetchAssetStatus calls fetch with asset module', async () => {
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchAssetStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('asset', true, {})
    })

    it('fetchCmdbStatus calls fetch with cmdb module', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'problem', 'change', 'release', 'asset', 'cmdb'],
      })
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchCmdbStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('cmdb', true, {})
    })

    it('fetchPurchaseStatus calls fetch with purchase module', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'problem', 'change', 'release', 'asset', 'purchase'],
      })
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchPurchaseStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('purchase', true, {})
    })

    it('fetchAssetMovementStatus calls fetch with asset_movement module', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['asset'],
      })
      mockFetchStatusesApi.mockResolvedValueOnce([])
      const store = useStatusStore()
      await store.fetchAssetMovementStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('asset_movement', true, {})
    })

    it('convenience fetch methods pass params through to fetch', async () => {
      mockFetchStatusesApi.mockResolvedValue([])
      const store = useStatusStore()
      await store.fetchRequestStatus({ archived: false })
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('request', true, { archived: false })
    })

    it('convenience fetch methods pass undefined params as empty object', async () => {
      mockFetchStatusesApi.mockResolvedValue([])
      const store = useStatusStore()
      await store.fetchProblemStatus()
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('problem', true, {})
    })
  })

  describe('convenience find methods', () => {
    it('findRequestStatus delegates to findStatus with request module', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findRequestStatus('open')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findChangeStatusFromId delegates to findStatusFromId with change module', () => {
      const store = useStatusStore()
      store.statuses['change'] = [{ id: 5, name: 'Review', systemName: 'review', stage: 'review' }]
      const result = store.findChangeStatusFromId(5)
      expect(result).toBeDefined()
      expect(result.name).toBe('Review')
    })

    it('findProblemStatus delegates to findStatus with problem module', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [
        { id: 1, name: 'Open', systemName: 'open' },
        { id: 2, name: 'Investigating', systemName: 'investigating' },
      ]
      const result = store.findProblemStatus('investigating')
      expect(result).toBeDefined()
      expect(result.id).toBe(2)
    })

    it('findChangeStatus delegates to findStatus with change module and supports changeStage', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        { id: 1, name: 'Pending', systemName: 'pending', stage: 'approval' },
        { id: 2, name: 'Pending', systemName: 'pending', stage: 'planning' },
      ]
      const result = store.findChangeStatus('pending', 'planning')
      expect(result).toBeDefined()
      expect(result.id).toBe(2)
      expect(result.stage).toBe('planning')
    })

    it('findReleaseStatus delegates to findStatus with release module', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        { id: 1, name: 'Building', systemName: 'building', stage: 'build' },
      ]
      const result = store.findReleaseStatus('building')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findAssetStatus delegates to findStatus with asset module', () => {
      const store = useStatusStore()
      store.statuses['asset'] = [{ id: 1, name: 'In Use', systemName: 'in_use' }]
      const result = store.findAssetStatus('in_use')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findCmdbStatus delegates to findStatus with cmdb module', () => {
      const store = useStatusStore()
      store.statuses['cmdb'] = [{ id: 1, name: 'Active', systemName: 'active' }]
      const result = store.findCmdbStatus('active')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findPurchaseStatus delegates to findStatus with purchase module', () => {
      const store = useStatusStore()
      store.statuses['purchase'] = [{ id: 1, name: 'Approved', systemName: 'approved' }]
      const result = store.findPurchaseStatus('approved')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findTaskStatus delegates to findStatus with task module', () => {
      const store = useStatusStore()
      store.statuses['task'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findTaskStatus('open')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findAssetMovementStatus delegates to findStatus with asset_movement module', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        { id: 1, name: 'Transfer', systemName: 'transfer', stage: 'request_transfer' },
      ]
      const result = store.findAssetMovementStatus('transfer')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findAssetMovementStatus supports changeStage filter', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        { id: 1, name: 'Pending', systemName: 'pending', stage: 'request_transfer' },
        { id: 2, name: 'Pending', systemName: 'pending', stage: 'transfer_approval' },
      ]
      const result = store.findAssetMovementStatus('pending', 'transfer_approval')
      expect(result).toBeDefined()
      expect(result.id).toBe(2)
    })
  })

  describe('convenience findFromId methods', () => {
    it('findRequestStatusFromId delegates to findStatusFromId with request module', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findRequestStatusFromId(1)
      expect(result).toBeDefined()
      expect(result.name).toBe('Open')
    })

    it('findProblemStatusFromId delegates to findStatusFromId with problem module', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [{ id: 10, name: 'Investigating', systemName: 'investigating' }]
      const result = store.findProblemStatusFromId(10)
      expect(result).toBeDefined()
      expect(result.name).toBe('Investigating')
    })

    it('findReleaseStatusFromId delegates to findStatusFromId with release module', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        { id: 7, name: 'Deploying', systemName: 'deploying', stage: 'deployment' },
      ]
      const result = store.findReleaseStatusFromId(7)
      expect(result).toBeDefined()
      expect(result.name).toBe('Deploying')
    })

    it('findAssetStatusFromId delegates to findStatusFromId with asset module', () => {
      const store = useStatusStore()
      store.statuses['asset'] = [{ id: 3, name: 'In Use', systemName: 'in_use' }]
      const result = store.findAssetStatusFromId(3)
      expect(result).toBeDefined()
      expect(result.name).toBe('In Use')
    })

    it('findCmdbStatusFromId delegates to findStatusFromId with cmdb module', () => {
      const store = useStatusStore()
      store.statuses['cmdb'] = [{ id: 4, name: 'Active', systemName: 'active' }]
      const result = store.findCmdbStatusFromId(4)
      expect(result).toBeDefined()
      expect(result.name).toBe('Active')
    })

    it('findPurchaseStatusFromId delegates to findStatusFromId with purchase module', () => {
      const store = useStatusStore()
      store.statuses['purchase'] = [{ id: 8, name: 'Approved', systemName: 'approved' }]
      const result = store.findPurchaseStatusFromId(8)
      expect(result).toBeDefined()
      expect(result.name).toBe('Approved')
    })

    it('findTaskStatusFromId delegates to findStatusFromId with task module', () => {
      const store = useStatusStore()
      store.statuses['task'] = [{ id: 15, name: 'Closed', systemName: 'closed' }]
      const result = store.findTaskStatusFromId(15)
      expect(result).toBeDefined()
      expect(result.name).toBe('Closed')
    })

    it('findAssetMovementStatusFromId delegates to findStatusFromId with asset_movement module', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        { id: 20, name: 'Transfer Complete', systemName: 'transfer_complete', stage: 'complete' },
      ]
      const result = store.findAssetMovementStatusFromId(20)
      expect(result).toBeDefined()
      expect(result.name).toBe('Transfer Complete')
    })

    it('findFromId methods return undefined when id does not exist', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      store.statuses['problem'] = [{ id: 2, name: 'Open', systemName: 'open' }]
      store.statuses['change'] = [{ id: 3, name: 'Open', systemName: 'open', stage: 'submitted' }]

      expect(store.findRequestStatusFromId(999)).toBeUndefined()
      expect(store.findProblemStatusFromId(999)).toBeUndefined()
      expect(store.findChangeStatusFromId(999)).toBeUndefined()
      expect(store.findReleaseStatusFromId(999)).toBeUndefined()
      expect(store.findAssetStatusFromId(999)).toBeUndefined()
      expect(store.findCmdbStatusFromId(999)).toBeUndefined()
      expect(store.findPurchaseStatusFromId(999)).toBeUndefined()
      expect(store.findTaskStatusFromId(999)).toBeUndefined()
      expect(store.findAssetMovementStatusFromId(999)).toBeUndefined()
    })
  })

  describe('convenience find methods return undefined for missing statuses', () => {
    it('all find methods return undefined when module has no statuses', () => {
      const store = useStatusStore()
      // No statuses set for any module

      expect(store.findRequestStatus('open')).toBeUndefined()
      expect(store.findProblemStatus('open')).toBeUndefined()
      expect(store.findChangeStatus('open')).toBeUndefined()
      expect(store.findReleaseStatus('open')).toBeUndefined()
      expect(store.findAssetStatus('open')).toBeUndefined()
      expect(store.findCmdbStatus('open')).toBeUndefined()
      expect(store.findPurchaseStatus('open')).toBeUndefined()
      expect(store.findTaskStatus('open')).toBeUndefined()
      expect(store.findAssetMovementStatus('open')).toBeUndefined()
    })
  })

  // ── Additional coverage: edge cases ──

  describe('findStatus edge cases', () => {
    it('matches status where both systemName and statusName are null', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Null System', systemName: null, stage: null }]
      // null statusName => (null||'') === (null||'') => '' === '' => true
      const result = store.findStatus('request', null)
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('matches status where both systemName and statusName are undefined', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Undef System', stage: null }]
      const result = store.findStatus('request', undefined)
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('returns undefined when module name does not exist in statuses', () => {
      const store = useStatusStore()
      const result = store.findStatus('totally_unknown', 'open')
      expect(result).toBeUndefined()
    })

    it('does not match when changeStage is provided but status has undefined stage', () => {
      const store = useStatusStore()
      store.statuses['change'] = [{ id: 1, name: 'Open', systemName: 'open', stage: undefined }]
      const result = store.findStatus('change', 'open', 'submitted')
      expect(result).toBeUndefined()
    })

    it('matches when changeStage and status stage are both empty strings', () => {
      const store = useStatusStore()
      store.statuses['change'] = [{ id: 1, name: 'Open', systemName: 'open', stage: '' }]
      const result = store.findStatus('change', 'open', '')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })
  })

  describe('findStatusFromId edge cases', () => {
    it('does not match when id types differ (string vs number)', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      // strict equality: 1 !== '1'
      const result = store.findStatusFromId('request', '1')
      expect(result).toBeUndefined()
    })

    it('returns undefined when id is null', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findStatusFromId('request', null)
      expect(result).toBeUndefined()
    })

    it('returns undefined when id is undefined', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const result = store.findStatusFromId('request', undefined)
      expect(result).toBeUndefined()
    })
  })

  describe('status data with missing/null fields', () => {
    it('getStatusesByModule handles status with all null optional fields', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 1,
          name: null,
          color: null,
          systemName: null,
          archived: null,
          default: null,
          runSla: null,
          stage: null,
          supportPortalStatusName: null,
        },
      ]
      const result = store.getStatusesByModule('request')
      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({
        color: null,
        key: 1,
        text: null,
        systemName: null,
        archived: null,
        default: null,
        runSla: null,
        stage: null,
        id: 1,
        name: null,
      })
    })

    it('getStatusesByModule handles status with undefined fields', () => {
      const store = useStatusStore()
      store.statuses['asset'] = [{ id: 2 }]
      const result = store.getStatusesByModule('asset')
      expect(result).toHaveLength(1)
      expect(result[0].key).toBe(2)
      expect(result[0].text).toBeUndefined()
    })

    it('getChangeStatus handles status with null stage in text formatting', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        {
          id: 1,
          name: 'Test',
          color: '#red',
          systemName: 'test',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
      ]
      const result = store.getChangeStatus
      // null stage does not match any orderedStages, so excluded
      expect(result).toHaveLength(0)
    })

    it('getReleaseStatus handles status with undefined stage', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        {
          id: 1,
          name: 'Test',
          color: '#red',
          systemName: 'test',
          archived: false,
          default: false,
          runSla: false,
          stage: undefined,
        },
      ]
      const result = store.getReleaseStatus
      expect(result).toHaveLength(0)
    })
  })

  describe('fetch with force option', () => {
    it('returns cached data when statuses already exist and force is not set', async () => {
      const store = useStatusStore()
      const cachedData = [{ id: 1, name: 'Cached', systemName: 'cached' }]
      store.statuses['request'] = cachedData

      const result = await store.fetch('request')
      expect(result).toEqual(cachedData)
      expect(mockFetchStatusesApi).not.toHaveBeenCalled()
    })

    it('re-fetches data when force option is true even if data exists', async () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Old', systemName: 'old' }]
      const newData = [{ id: 2, name: 'New', systemName: 'new' }]
      mockFetchStatusesApi.mockResolvedValueOnce(newData)

      const result = await store.fetch('request', { force: true })
      expect(mockFetchStatusesApi).toHaveBeenCalledWith('request', true, {})
      expect(result).toEqual(newData)
    })
  })

  describe('fetch API error handling', () => {
    it('logs error message to console on API failure', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockFetchStatusesApi.mockRejectedValueOnce(new Error('Network timeout'))

      const store = useStatusStore()
      await store.fetch('request')

      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to fetch status for request:',
        expect.any(Error)
      )
      consoleSpy.mockRestore()
    })

    it('does not set statuses entry on API failure', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      mockFetchStatusesApi.mockRejectedValueOnce(new Error('Server error'))

      const store = useStatusStore()
      await store.fetch('request')

      expect(store.statuses['request']).toBeUndefined()
      console.error.mockRestore()
    })
  })

  describe('module-specific status isolation', () => {
    it('statuses for different modules are completely independent', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        {
          id: 1,
          name: 'Open',
          systemName: 'open',
          color: '#green',
          archived: false,
          default: true,
          runSla: true,
          stage: null,
        },
      ]
      store.statuses['problem'] = [
        {
          id: 2,
          name: 'Investigating',
          systemName: 'investigating',
          color: '#blue',
          archived: false,
          default: false,
          runSla: false,
          stage: null,
        },
      ]

      const requestStatuses = store.getStatusesByModule('request')
      const problemStatuses = store.getStatusesByModule('problem')

      expect(requestStatuses).toHaveLength(1)
      expect(problemStatuses).toHaveLength(1)
      expect(requestStatuses[0].id).toBe(1)
      expect(problemStatuses[0].id).toBe(2)
    })

    it('findStatus does not cross module boundaries', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      store.statuses['problem'] = [{ id: 2, name: 'Closed', systemName: 'closed' }]

      expect(store.findStatus('request', 'closed')).toBeUndefined()
      expect(store.findStatus('problem', 'open')).toBeUndefined()
    })

    it('findStatusFromId does not cross module boundaries', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      store.statuses['problem'] = [{ id: 2, name: 'Closed', systemName: 'closed' }]

      expect(store.findStatusFromId('request', 2)).toBeUndefined()
      expect(store.findStatusFromId('problem', 1)).toBeUndefined()
    })

    it('destroy clears all modules at once', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1 }]
      store.statuses['problem'] = [{ id: 2 }]
      store.statuses['change'] = [{ id: 3 }]

      store.destroy()

      expect(store.statuses).toEqual({})
      expect(store.getStatusesByModule('request')).toEqual([])
      expect(store.getStatusesByModule('problem')).toEqual([])
      expect(store.getStatusesByModule('change')).toEqual([])
    })
  })

  describe('fetch for unsupported module types', () => {
    it('returns empty array for module not in STATUS_SUPPORTED_MODULES even if in availableModules', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'patch'],
      })
      const store = useStatusStore()
      const result = await store.fetch('patch')
      expect(result).toEqual([])
      expect(mockFetchStatusesApi).not.toHaveBeenCalled()
    })
  })

  describe('init filters to supported modules only', () => {
    it('does not fetch for modules not in STATUS_SUPPORTED_MODULES', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'patch', 'deployment'],
      })
      mockFetchStatusesApi.mockResolvedValue([])

      const store = useStatusStore()
      await store.init()

      const calledModules = mockFetchStatusesApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('request')
      expect(calledModules).toContain('task')
      expect(calledModules).not.toContain('patch')
      expect(calledModules).not.toContain('deployment')
    })
  })
})
