import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Integration test: Request Listing Flow
 *
 * Tests the request listing data flow including:
 * 1. API calls with qualifications
 * 2. Response transformation
 * 3. Search qualification building
 */

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

vi.mock('@data/form', () => ({
  transformForm: vi.fn((data) => data),
}))

vi.mock('@data/feedback', () => ({
  transformFeedbackSetting: vi.fn((data) => data),
}))

vi.mock('@data/ticket', () => ({
  transformFeedbackForServer: vi.fn((data) => data),
  transformTicketForDetail: vi.fn((data) => data),
}))

vi.mock('@data/conversation', () => ({
  transformConversation: vi.fn((item) => item),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
}))

import api from '@api'
import { getMyRequestsApi, getMyChangesApi, getChangeDetailsApi } from '../../support-portal-api'

describe('Integration: Request Listing Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('request listing with pagination', () => {
    it('fetches first page of requests', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, subject: 'Request 1', createdTime: 100, statusId: 1, priorityId: 2 },
          { id: 2, subject: 'Request 2', createdTime: 200, statusId: 2, priorityId: 1 },
        ],
        totalCount: 10,
      })
      const result = await getMyRequestsApi(null, 2, 0)
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(10)
    })

    it('fetches second page with offset', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 3, subject: 'Request 3', createdTime: 300, statusId: 1 }],
        totalCount: 10,
      })
      const result = await getMyRequestsApi(null, 2, 2)
      expect(result.items).toHaveLength(1)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 2, size: 2 },
        })
      )
    })
  })

  describe('request listing with qualifications', () => {
    it('applies open status filter', async () => {
      const quals = {
        quals: [
          {
            fieldName: 'statusId',
            operator: 'equal',
            value: 1,
            valueType: 'long',
            operandType: 'db',
          },
        ],
      }
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyRequestsApi(quals, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myRequest/search/byqual',
        { qualDetails: quals },
        expect.any(Object)
      )
    })
  })

  describe('request data transformation', () => {
    it('maps all fields correctly from API response', async () => {
      api.post.mockResolvedValue({
        objectList: [
          {
            id: 42,
            subject: 'Test Request',
            name: 'REQ-042',
            createdTime: 1700000000,
            statusId: 1,
            sourceId: 2,
            feedbackRating: 4,
            lastResolvedTime: 1700001000,
            createdById: 5,
            requesterId: 6,
            requesterName: 'John Doe',
            priorityId: 3,
            urgencyId: 2,
            templateId: 10,
            impactId: 1,
            locationId: 4,
            technicianId: 7,
            groupId: 8,
            categoryId: 9,
            departmentId: 11,
            vendorId: 12,
            fieldValueDetails: { 100: 'custom_val' },
            lastClosedTime: 1700002000,
            approvalStatus: 'approved',
            dueBy: 1700003000,
            oldDueBy: 1699999000,
          },
        ],
        totalCount: 1,
      })
      const result = await getMyRequestsApi(null, 10, 0)
      const item = result.items[0]

      expect(item.id).toBe(42)
      expect(item.subject).toBe('Test Request')
      expect(item.name).toBe('REQ-042')
      expect(item.createdAt).toBe(1700000000)
      expect(item.statusId).toBe(1)
      expect(item.sourceId).toBe(2)
      expect(item.rating).toBe(4)
      expect(item.resolvedAt).toBe(1700001000)
      expect(item.createdBy).toBe(5)
      expect(item.requesterId).toBe(6)
      expect(item.requester).toBe(6)
      expect(item.requesterName).toBe('John Doe')
      expect(item.priorityId).toBe(3)
      expect(item.technicianId).toBe(7)
      expect(item['100']).toBe('custom_val')
      expect(item.lastClosedTime).toBe(1700002000)
      expect(item.approvalStatus).toBe('approved')
      expect(item.dueBy).toBe(1700003000)
    })
  })

  describe('changes listing', () => {
    it('fetches changes with pagination', async () => {
      api.post.mockResolvedValue({
        objectList: [
          {
            id: 1,
            name: 'CHG-001',
            subject: 'Change 1',
            createdTime: 100,
            technicianId: 5,
            statusId: 1,
            priorityId: 2,
            changeTypeId: 1,
            riskTypeId: 1,
            approvalStatus: 'pending',
          },
        ],
        totalCount: 1,
      })
      const result = await getMyChangesApi(null, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].assignee).toBe(5)
      expect(result.items[0].changeTypeId).toBe(1)
    })
  })

  describe('change details', () => {
    it('fetches single change details', async () => {
      api.get.mockResolvedValue({ id: 42, subject: 'Change Detail' })
      const result = await getChangeDetailsApi(42)
      expect(api.get).toHaveBeenCalledWith('/cportal/change/42')
    })
  })
})
