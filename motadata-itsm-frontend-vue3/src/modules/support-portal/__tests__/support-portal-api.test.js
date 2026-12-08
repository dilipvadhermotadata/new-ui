import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@data/form', () => ({
  transformForm: vi.fn((data) => ({ ...data, transformed: true })),
}))
vi.mock('@data/feedback', () => ({
  transformFeedbackSetting: vi.fn((data) => ({ ...data, feedbackTransformed: true })),
}))
vi.mock('@data/ticket', () => ({
  transformFeedbackForServer: vi.fn((data) => ({ ...data, serverFormat: true })),
  transformTicketForDetail: vi.fn((data) => ({ ...data, detailFormat: true })),
}))
vi.mock('@data/conversation', () => ({
  transformConversation: vi.fn((item) => ({ ...item, conversationTransformed: true })),
}))
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
}))

// mock module config
vi.mock('../config', () => ({
  default: { translationKey: 'support-portal-module' },
}))

import api from '@api'
import { transformForm } from '@data/form'
import { transformFeedbackSetting } from '@data/feedback'
import { transformFeedbackForServer, transformTicketForDetail } from '@data/ticket'
import { transformConversation } from '@data/conversation'

import {
  getMyRequestsApi,
  getFeedbackForm,
  sendFeedbackForm,
  resetPasswordApi,
  unlockAccountApi,
  validateAnswerApi,
  validateUserApi,
  selfServiceEnabledApi,
  getFeedbackSettings,
  getLatestFeedback,
  getMyChangesApi,
  getChangeDetailsApi,
  getPendingFeedbackCountApi,
} from '../support-portal-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('support-portal-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getMyRequestsApi', () => {
    it('posts to correct endpoint', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyRequestsApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myRequest/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 }, notify: false })
      )
    })

    it('includes qualDetails when qualifications provided', async () => {
      const quals = { quals: [{ field: 'statusId' }] }
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyRequestsApi(quals, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myRequest/search/byqual',
        { qualDetails: quals },
        expect.any(Object)
      )
    })

    it('uses default size 1000 when limit is undefined', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyRequestsApi(null, undefined, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('uses default offset 0 when not provided', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyRequestsApi(null, 10, undefined)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 10 } })
      )
    })

    it('transforms response items correctly', async () => {
      const rawRequest = {
        id: 1,
        subject: 'Test',
        name: 'REQ-001',
        createdTime: 1234567890,
        statusId: 2,
        sourceId: 3,
        feedbackRating: 5,
        lastResolvedTime: 1234567900,
        createdById: 10,
        requesterId: 11,
        requesterName: 'John',
        priorityId: 4,
        urgencyId: 5,
        templateId: 6,
        impactId: 7,
        locationId: 8,
        technicianId: 9,
        groupId: 12,
        categoryId: 13,
        departmentId: 14,
        vendorId: 15,
        fieldValueDetails: { customField1: 'val1' },
        lastClosedTime: 1234567910,
        approvalStatus: 'approved',
        dueBy: 1234567920,
        oldDueBy: 1234567800,
      }
      api.post.mockResolvedValue({ objectList: [rawRequest], totalCount: 1 })
      const result = await getMyRequestsApi(null, 10, 0)

      expect(result.items).toHaveLength(1)
      const item = result.items[0]
      expect(item.id).toBe(1)
      expect(item.subject).toBe('Test')
      expect(item.createdAt).toBe(1234567890)
      expect(item.rating).toBe(5)
      expect(item.resolvedAt).toBe(1234567900)
      expect(item.createdBy).toBe(10)
      expect(item.requesterId).toBe(11)
      expect(item.requester).toBe(11)
      expect(item.customField1).toBe('val1')
      expect(item.approvalStatus).toBe('approved')
      expect(item.dueBy).toBe(1234567920)
      expect(result.total).toBe(1)
    })

    it('handles null objectList', async () => {
      api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await getMyRequestsApi(null, 10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('getFeedbackForm', () => {
    it('calls correct endpoint with notify false', async () => {
      api.get.mockResolvedValue({ fields: [] })
      await getFeedbackForm()
      expect(api.get).toHaveBeenCalledWith('/module/feedback/form', { notify: false })
    })

    it('transforms response with transformForm', async () => {
      api.get.mockResolvedValue({ fields: [] })
      const result = await getFeedbackForm()
      expect(transformForm).toHaveBeenCalled()
      expect(result.transformed).toBe(true)
    })
  })

  describe('sendFeedbackForm', () => {
    it('posts to correct endpoint with id', async () => {
      api.post.mockResolvedValue({})
      await sendFeedbackForm(42, { rating: 5 })
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/request/42/feedback',
        expect.objectContaining({ serverFormat: true }),
        expect.any(Object)
      )
    })

    it('transforms data with transformFeedbackForServer', async () => {
      api.post.mockResolvedValue({})
      await sendFeedbackForm(1, { rating: 3 })
      expect(transformFeedbackForServer).toHaveBeenCalledWith({ rating: 3 })
    })
  })

  describe('resetPasswordApi', () => {
    it('posts to public reset_password endpoint', async () => {
      api.post.mockResolvedValue({})
      const data = { email: 'test@test.com', password: '123' }
      await resetPasswordApi(data)
      expect(api.post).toHaveBeenCalledWith(
        '/public/selfservice/reset_password',
        data,
        expect.objectContaining({ notification: expect.any(Object) })
      )
    })
  })

  describe('unlockAccountApi', () => {
    it('posts email to unlock_account endpoint', async () => {
      api.post.mockResolvedValue({})
      await unlockAccountApi('test@test.com')
      expect(api.post).toHaveBeenCalledWith(
        '/public/selfservice/unlock_account',
        'test@test.com',
        expect.any(Object)
      )
    })
  })

  describe('validateAnswerApi', () => {
    it('posts question/answer/email/selfServiceType/verificationToken data', async () => {
      api.post.mockResolvedValue({})
      await validateAnswerApi('q1', 'answer1', 'a@b.com', 'reset_password', 'vtok')
      expect(api.post).toHaveBeenCalledWith(
        '/public/selfservice/question/verify',
        {
          questionToVerify: { key: 'q1', value: 'answer1' },
          email: 'a@b.com',
          selfServiceType: 'reset_password',
          verificationToken: 'vtok',
        },
        expect.any(Object)
      )
    })
  })

  describe('validateUserApi', () => {
    it('posts to user validate endpoint', async () => {
      api.post.mockResolvedValue({})
      const data = { email: 'test@test.com' }
      await validateUserApi(data)
      expect(api.post).toHaveBeenCalledWith(
        '/public/selfservice/user/validate',
        data,
        expect.any(Object)
      )
    })
  })

  describe('selfServiceEnabledApi', () => {
    it('calls GET /public/selfservice/enabled', async () => {
      api.get.mockResolvedValue({})
      await selfServiceEnabledApi()
      expect(api.get).toHaveBeenCalledWith('/public/selfservice/enabled')
    })

    it('rejects when the endpoint fails', async () => {
      api.get.mockRejectedValueOnce(new Error('disabled'))
      await expect(selfServiceEnabledApi()).rejects.toThrow('disabled')
    })
  })

  describe('getFeedbackSettings', () => {
    it('gets /feedbacksetting and transforms with transformFeedbackSetting', async () => {
      api.get.mockResolvedValue({ enabled: true })
      const result = await getFeedbackSettings()
      expect(api.get).toHaveBeenCalledWith('/feedbacksetting')
      expect(transformFeedbackSetting).toHaveBeenCalled()
      expect(result.feedbackTransformed).toBe(true)
    })
  })

  describe('getLatestFeedback', () => {
    it('calls correct endpoint with module and id', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getLatestFeedback('request', 42, 10, 0)
      expect(api.get).toHaveBeenCalledWith(
        '/cportal/request/42/allfeedbacks',
        expect.objectContaining({ params: { offset: 0, size: 10 }, notify: false })
      )
    })

    it('uses default size and offset', async () => {
      api.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getLatestFeedback('request', 42, undefined, undefined)
      expect(api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('transforms items with transformConversation', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1, text: 'feedback' }], totalCount: 1 })
      const result = await getLatestFeedback('request', 42, 10, 0)
      expect(transformConversation).toHaveBeenCalled()
      expect(result.items[0].conversationTransformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('handles null objectList', async () => {
      api.get.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await getLatestFeedback('request', 42, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getMyChangesApi', () => {
    it('posts to correct endpoint', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyChangesApi(null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myChanges/search/byqual',
        {},
        expect.objectContaining({ params: { offset: 0, size: 10 }, notify: false })
      )
    })

    it('includes qualDetails when qualifications provided', async () => {
      const quals = { quals: [] }
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyChangesApi(quals, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        { qualDetails: quals },
        expect.any(Object)
      )
    })

    it('transforms change items correctly', async () => {
      const rawChange = {
        id: 1,
        name: 'CHG-001',
        subject: 'Change Test',
        createdTime: 123,
        technicianId: 5,
        statusId: 2,
        priorityId: 3,
        changeTypeId: 4,
        riskTypeId: 6,
        approvalStatus: 'pending',
      }
      api.post.mockResolvedValue({ objectList: [rawChange], totalCount: 1 })
      const result = await getMyChangesApi(null, 10, 0)
      const item = result.items[0]
      expect(item.id).toBe(1)
      expect(item.name).toBe('CHG-001')
      expect(item.subject).toBe('Change Test')
      expect(item.createdAt).toBe(123)
      expect(item.assignee).toBe(5)
      expect(item.changeTypeId).toBe(4)
      expect(item.riskTypeId).toBe(6)
      expect(item.approvalStatus).toBe('pending')
    })

    it('uses defaults for undefined limit and offset', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getMyChangesApi(null, undefined, undefined)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValue({ objectList: null, totalCount: 0 })
      const result = await getMyChangesApi(null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('getChangeDetailsApi', () => {
    it('calls correct endpoint and transforms with transformTicketForDetail', async () => {
      api.get.mockResolvedValue({ id: 1 })
      const result = await getChangeDetailsApi(42)
      expect(api.get).toHaveBeenCalledWith('/cportal/change/42')
      expect(transformTicketForDetail).toHaveBeenCalled()
      expect(result.detailFormat).toBe(true)
    })
  })

  describe('getPendingFeedbackCountApi', () => {
    it('calls correct endpoint', async () => {
      api.get.mockResolvedValue({ count: 5 })
      await getPendingFeedbackCountApi()
      expect(api.get).toHaveBeenCalledWith('/request/pendingfeedbackcount')
    })
  })
})
