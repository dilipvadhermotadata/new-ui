import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Integration test: Feedback Submission Flow
 *
 * Tests the complete flow of:
 * 1. Loading feedback form configuration
 * 2. Submitting feedback for a request
 * 3. Fetching latest feedback comments
 * 4. Getting pending feedback count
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
  transformFeedbackForServer: vi.fn((data) => ({ ...data, transformed: true })),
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
import {
  getFeedbackForm,
  sendFeedbackForm,
  getLatestFeedback,
  getFeedbackSettings,
  getPendingFeedbackCountApi,
} from '../../support-portal-api'

describe('Integration: Feedback Submission Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads feedback form with fields', async () => {
    const formData = {
      fields: [
        { id: 1, paramName: 'rating', type: 'number', title: 'Rating' },
        { id: 2, paramName: 'comment', type: 'text', title: 'Comment' },
      ],
    }
    api.get.mockResolvedValue(formData)
    const result = await getFeedbackForm()
    expect(result.fields).toHaveLength(2)
  })

  it('submits feedback with transformed data', async () => {
    api.post.mockResolvedValue({ success: true })
    const feedbackData = { rating: 5, comment: 'Great service!' }
    await sendFeedbackForm(42, feedbackData)
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/request/42/feedback',
      expect.objectContaining({ transformed: true }),
      expect.any(Object)
    )
  })

  it('retrieves latest feedback for a request', async () => {
    api.get.mockResolvedValue({
      objectList: [
        { id: 1, description: 'feedback 1', rating: 4 },
        { id: 2, description: 'feedback 2', rating: 5 },
      ],
      totalCount: 2,
    })
    const result = await getLatestFeedback('request', 42, 10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('handles feedback form load failure', async () => {
    api.get.mockRejectedValue(new Error('Network error'))
    await expect(getFeedbackForm()).rejects.toThrow('Network error')
  })

  it('handles feedback submission failure', async () => {
    api.post.mockRejectedValue(new Error('Server error'))
    await expect(sendFeedbackForm(42, { rating: 3 })).rejects.toThrow('Server error')
  })

  it('loads feedback settings', async () => {
    api.get.mockResolvedValue({
      enabled: true,
      showOnClosed: true,
      showOnResolved: false,
    })
    const result = await getFeedbackSettings()
    expect(result.enabled).toBe(true)
  })

  it('gets pending feedback count', async () => {
    api.get.mockResolvedValue({ count: 5 })
    const result = await getPendingFeedbackCountApi()
    expect(api.get).toHaveBeenCalledWith('/request/pendingfeedbackcount')
  })

  describe('full flow: load form → submit → verify', () => {
    it('completes the entire feedback cycle', async () => {
      // Step 1: Load form
      api.get.mockResolvedValueOnce({
        fields: [{ id: 1, paramName: 'rating', type: 'number' }],
      })
      const form = await getFeedbackForm()
      expect(form.fields).toBeTruthy()

      // Step 2: Submit feedback
      api.post.mockResolvedValueOnce({ success: true })
      await sendFeedbackForm(42, { rating: 5 })
      expect(api.post).toHaveBeenCalled()

      // Step 3: Verify feedback appears
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1, rating: 5 }],
        totalCount: 1,
      })
      const feedback = await getLatestFeedback('request', 42, 10, 0)
      expect(feedback.items).toHaveLength(1)
    })
  })
})
