import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const { mockTransformMyApproval, mockTransformApprover } = vi.hoisted(() => ({
  mockTransformMyApproval: vi.fn((d) => ({ ...d, transformed: true })),
  mockTransformApprover: vi.fn((d) => ({ ...d, approverTransformed: true })),
}))

const { mockTransformTicketForDetail } = vi.hoisted(() => ({
  mockTransformTicketForDetail: vi.fn((d) => ({ ...d, ticketTransformed: true })),
}))

const { mockTransformAssetForDetail } = vi.hoisted(() => ({
  mockTransformAssetForDetail: vi.fn((d) => ({ ...d, assetTransformed: true })),
}))

const { mockTransformKnowledge } = vi.hoisted(() => ({
  mockTransformKnowledge: vi.fn((d) => ({ ...d, knowledgeTransformed: true })),
}))

const { mockTransformPurchaseForDetail } = vi.hoisted(() => ({
  mockTransformPurchaseForDetail: vi.fn((d) => ({ ...d, purchaseTransformed: true })),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_FIELD_TRANSITION_HISTORY: 'asset_field_transition_history',
    CI_FIELD_TRANSITION_HISTORY: 'ci_field_transition_history',
    CMDB: 'cmdb',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))
vi.mock('@data/ticket', () => ({
  transformTicketForDetail: mockTransformTicketForDetail,
}))
vi.mock('@data/asset', () => ({
  transformAssetForDetail: mockTransformAssetForDetail,
}))
vi.mock('@data/approval', () => ({
  transformMyApproval: mockTransformMyApproval,
  transformApprover: mockTransformApprover,
}))
vi.mock('@data/knowledge', () => ({
  transformKnowledge: mockTransformKnowledge,
}))
vi.mock('@data/purchase', () => ({
  transformPurchaseForDetail: mockTransformPurchaseForDetail,
}))

import {
  getMyApprovalsApi,
  getApproverApi,
  getApprovalResourceDetailApi,
  getRequestChangeApprovalDetailApi,
  getApprovalById,
  checkRecordAccessApi,
} from '../my-approval-api'

describe('my-approval-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ─── getMyApprovalsApi ─────────────────────────────────────

  describe('getMyApprovalsApi', () => {
    it('calls POST on /myapproval/search/byqual when not public', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, 10, 0, null)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/myapproval/search/byqual',
        {},
        {
          params: { offset: 0, size: 10 },
          notify: false,
        }
      )
    })

    it('prepends /cportal when isPublic is true', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(true, null, 10, 0, null)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/cportal/myapproval/search/byqual',
        expect.anything(),
        expect.anything()
      )
    })

    it('sends qualDetails when qualifications are provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      const quals = { quals: [{ paramName: 'status', value: 'pending' }] }

      await getMyApprovalsApi(false, quals, 10, 0, null)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/myapproval/search/byqual',
        { qualDetails: quals },
        expect.anything()
      )
    })

    it('sends empty body when qualifications are null', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, 10, 0, null)

      expect(mockApi.post).toHaveBeenCalledWith('/myapproval/search/byqual', {}, expect.anything())
    })

    it('uses offset 0 when offset is falsy', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, 10, undefined, null)

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].params.offset).toBe(0)
    })

    it('uses size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, undefined, 0, null)

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].params.size).toBe(1000)
    })

    it('uses provided limit as size', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, 25, 0, null)

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].params.size).toBe(25)
    })

    it('includes sort_by when sortedColumn is provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, 10, 0, 'createdTime')

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].params.sort_by).toBe('createdTime')
    })

    it('omits sort_by when sortedColumn is falsy', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, 10, 0, null)

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].params).not.toHaveProperty('sort_by')
    })

    it('transforms response items through transformMyApproval', async () => {
      const rawItems = [
        { id: 1, name: 'Approval 1' },
        { id: 2, name: 'Approval 2' },
      ]
      mockApi.post.mockResolvedValue({ objectList: rawItems, totalCount: 2 })

      const result = await getMyApprovalsApi(false, null, 10, 0, null)

      expect(mockTransformMyApproval).toHaveBeenCalledTimes(2)
      expect(mockTransformMyApproval).toHaveBeenCalledWith(rawItems[0], 0, rawItems)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({ id: 1, name: 'Approval 1', transformed: true })
    })

    it('returns total from totalCount', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 42 })

      const result = await getMyApprovalsApi(false, null, 10, 0, null)

      expect(result.total).toBe(42)
    })

    it('handles empty objectList gracefully', async () => {
      mockApi.post.mockResolvedValue({ totalCount: 0 })

      const result = await getMyApprovalsApi(false, null, 10, 0, null)

      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('correctly paginates with offset and limit', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 100 })

      await getMyApprovalsApi(false, null, 20, 40, null)

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].params.offset).toBe(40)
      expect(callArgs[2].params.size).toBe(20)
    })

    it('sets notify to false in request config', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(false, null, 10, 0, null)

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].notify).toBe(false)
    })
  })

  // ─── getApproverApi ────────────────────────────────────────

  describe('getApproverApi', () => {
    it('calls GET on /approver/:id when not public', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })

      await getApproverApi(5)

      expect(mockApi.get).toHaveBeenCalledWith('/approver/5', {
        params: {},
      })
    })

    it('prepends /cportal when isPublic is true', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })

      await getApproverApi(5, true)

      expect(mockApi.get).toHaveBeenCalledWith('/cportal/approver/5', {
        params: {},
      })
    })

    it('passes additionalUrlParams in params', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })

      await getApproverApi(5, false, { archived: true, extra: 'val' })

      expect(mockApi.get).toHaveBeenCalledWith('/approver/5', {
        params: { archived: true, extra: 'val' },
      })
    })

    it('defaults isPublic to false and additionalUrlParams to empty', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })

      await getApproverApi(5)

      expect(mockApi.get).toHaveBeenCalledWith('/approver/5', {
        params: {},
      })
    })

    it('transforms response through transformApprover', async () => {
      const raw = { id: 5, status: 'pending' }
      mockApi.get.mockResolvedValue(raw)

      const result = await getApproverApi(5)

      expect(mockTransformApprover).toHaveBeenCalledWith(raw)
      expect(result).toEqual({ id: 5, status: 'pending', approverTransformed: true })
    })
  })

  // ─── getApprovalResourceDetailApi ──────────────────────────

  describe('getApprovalResourceDetailApi', () => {
    it('uses /cportal/approval/ URL when isPublic is true', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })

      await getApprovalResourceDetailApi('request', 1, true)

      expect(mockApi.get).toHaveBeenCalledWith('/cportal/approval/request/1')
    })

    it('uses /ref/approval/ URL when not public', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })

      await getApprovalResourceDetailApi('request', 1, false)

      expect(mockApi.get).toHaveBeenCalledWith('/request/ref/approval/1')
    })

    it('transforms with transformAssetForDetail for ASSET module', async () => {
      const raw = { id: 10, type: 'hardware' }
      mockApi.get.mockResolvedValue(raw)

      const result = await getApprovalResourceDetailApi('asset', 10, false)

      expect(mockTransformAssetForDetail).toHaveBeenCalledWith(raw)
      expect(result.assetTransformed).toBe(true)
    })

    it('transforms with transformAssetForDetail for ASSET_HARDWARE module', async () => {
      mockApi.get.mockResolvedValue({ id: 10 })

      await getApprovalResourceDetailApi('asset_hardware', 10, false)

      expect(mockTransformAssetForDetail).toHaveBeenCalled()
    })

    it('transforms with transformAssetForDetail for ASSET_NON_IT module', async () => {
      mockApi.get.mockResolvedValue({ id: 10 })

      await getApprovalResourceDetailApi('asset_non_it', 10, false)

      expect(mockTransformAssetForDetail).toHaveBeenCalled()
    })

    it('transforms with transformAssetForDetail for ASSET_CONSUMABLE module', async () => {
      mockApi.get.mockResolvedValue({ id: 10 })

      await getApprovalResourceDetailApi('asset_consumable', 10, false)

      expect(mockTransformAssetForDetail).toHaveBeenCalled()
    })

    it('transforms with transformAssetForDetail for ASSET_FIELD_TRANSITION_HISTORY', async () => {
      mockApi.get.mockResolvedValue({ id: 10 })

      await getApprovalResourceDetailApi('asset_field_transition_history', 10, false)

      expect(mockTransformAssetForDetail).toHaveBeenCalled()
    })

    it('transforms with transformAssetForDetail for CI_FIELD_TRANSITION_HISTORY', async () => {
      mockApi.get.mockResolvedValue({ id: 10 })

      await getApprovalResourceDetailApi('ci_field_transition_history', 10, false)

      expect(mockTransformAssetForDetail).toHaveBeenCalled()
    })

    it('transforms with transformAssetForDetail for CMDB module', async () => {
      mockApi.get.mockResolvedValue({ id: 10 })

      await getApprovalResourceDetailApi('cmdb', 10, false)

      expect(mockTransformAssetForDetail).toHaveBeenCalled()
    })

    it('transforms with transformKnowledge for KNOWLEDGE module', async () => {
      const raw = { id: 20, title: 'Article' }
      mockApi.get.mockResolvedValue(raw)

      const result = await getApprovalResourceDetailApi('knowledge', 20, false)

      expect(mockTransformKnowledge).toHaveBeenCalledWith(raw)
      expect(result.knowledgeTransformed).toBe(true)
    })

    it('transforms with transformPurchaseForDetail for PURCHASE module', async () => {
      const raw = { id: 30, amount: 500 }
      mockApi.get.mockResolvedValue(raw)

      const result = await getApprovalResourceDetailApi('purchase', 30, false)

      expect(mockTransformPurchaseForDetail).toHaveBeenCalledWith(raw)
      expect(result.purchaseTransformed).toBe(true)
    })

    it('transforms with transformTicketForDetail for ticket modules (default)', async () => {
      const raw = { id: 40, subject: 'Ticket' }
      mockApi.get.mockResolvedValue(raw)

      const result = await getApprovalResourceDetailApi('request', 40, false)

      expect(mockTransformTicketForDetail).toHaveBeenCalledWith(raw)
      expect(result.ticketTransformed).toBe(true)
    })

    it('treats problem module as ticket type', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })

      await getApprovalResourceDetailApi('problem', 1, false)

      expect(mockTransformTicketForDetail).toHaveBeenCalled()
      expect(mockTransformAssetForDetail).not.toHaveBeenCalled()
      expect(mockTransformKnowledge).not.toHaveBeenCalled()
      expect(mockTransformPurchaseForDetail).not.toHaveBeenCalled()
    })

    it('treats change module as ticket type', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })

      await getApprovalResourceDetailApi('change', 1, false)

      expect(mockTransformTicketForDetail).toHaveBeenCalled()
    })

    it('treats release module as ticket type', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })

      await getApprovalResourceDetailApi('release', 1, false)

      expect(mockTransformTicketForDetail).toHaveBeenCalled()
    })
  })

  // ─── getRequestChangeApprovalDetailApi ─────────────────────

  describe('getRequestChangeApprovalDetailApi', () => {
    it('uses /cportal/approval/ URL when isPublic is true', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })

      await getRequestChangeApprovalDetailApi('request', 1, true)

      expect(mockApi.get).toHaveBeenCalledWith('/cportal/approval/request/1')
    })

    it('uses /ref/approval/ URL when not public', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })

      await getRequestChangeApprovalDetailApi('request', 1, false)

      expect(mockApi.get).toHaveBeenCalledWith('/request/ref/approval/1')
    })

    it('always transforms response with transformTicketForDetail', async () => {
      const raw = { id: 1, subject: 'Change request' }
      mockApi.get.mockResolvedValue(raw)

      const result = await getRequestChangeApprovalDetailApi('change', 1, false)

      expect(mockTransformTicketForDetail).toHaveBeenCalledWith(raw)
      expect(result.ticketTransformed).toBe(true)
    })
  })

  // ─── getApprovalById ───────────────────────────────────────

  describe('getApprovalById', () => {
    it('calls GET on /public/myapproval/:id', async () => {
      mockApi.get.mockResolvedValue({ id: 99 })

      const result = await getApprovalById(99)

      expect(mockApi.get).toHaveBeenCalledWith('/public/myapproval/99')
      expect(result).toEqual({ id: 99 })
    })

    it('does not apply any transform on the response', async () => {
      const raw = { id: 99, name: 'Public Approval' }
      mockApi.get.mockResolvedValue(raw)

      const result = await getApprovalById(99)

      expect(mockTransformMyApproval).not.toHaveBeenCalled()
      expect(mockTransformApprover).not.toHaveBeenCalled()
      expect(result).toEqual(raw)
    })
  })
  describe('checkRecordAccessApi', () => {
    it('calls the scoped record endpoint silently for technicians', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })

      const result = await checkRecordAccessApi('request', 5, false)

      expect(mockApi.get).toHaveBeenCalledWith('/request/5', { notify: false, loader: false })
      expect(result).toBe(true)
    })

    it.each(['request', 'change'])(
      'probes the guarded /cportal/%s/{id} endpoint for portal approvers',
      async (moduleName) => {
        mockApi.get.mockResolvedValue({ id: 5 })

        const result = await checkRecordAccessApi(moduleName, 5, true)

        expect(mockApi.get).toHaveBeenCalledWith(`/cportal/${moduleName}/5`, {
          notify: false,
          loader: false,
        })
        expect(result).toBe(true)
      }
    )

    it.each([
      ['asset_hardware', '/asset/asset_hardware/5'],
      ['asset_non_it', '/asset/asset_non_it/5'],
      ['cmdb', '/cmdb/ci/cmdb/5'],
    ])('uses the %s details endpoint', async (moduleName, url) => {
      mockApi.get.mockResolvedValue({ id: 5 })

      await checkRecordAccessApi(moduleName, 5, false)

      expect(mockApi.get).toHaveBeenCalledWith(url, { notify: false, loader: false })
    })

    it('resolves false when the record is outside the user scope', async () => {
      mockApi.get.mockRejectedValue({ response: { status: 403 } })

      await expect(checkRecordAccessApi('request', 5, false)).resolves.toBe(false)
    })
  })
})
