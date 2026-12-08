/**
 * Integration: Feedback Submission Flow
 * Tests: Public page → fetch form with uarToken → render form → submit feedback → success
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request' },
  query: { uarToken: 'valid-token-123' },
  meta: { public: true },
  name: 'ticket.feedback',
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => mockRoute,
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({ companyFavicon: { value: '' } }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))
vi.mock('@/composables/useBranding', () => ({
  useBrandingComposable: () => ({ companyLogo: '/logo.png', homeRoute: { name: 'home' } }),
}))
vi.mock('@/data/form', () => ({ transformForm: vi.fn((f) => ({ fields: f.fields || [] })) }))
vi.mock('@/data/ticket', () => ({
  transformFeedbackForServer: vi.fn((d) => ({ ...d, _feedbackTransformed: true })),
  transformTicketForList: vi.fn((t) => ({ ...t, name: t.name || 'REQ-001' })),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '2025-01-01') }))
vi.mock('@/constants', () => ({ default: { FEEDBACK: 'feedback' } }))

import Api from '@api'
import FeedbackPage from '../../views/feedback-page.vue'

describe('Integration: Feedback Submission Flow', () => {
  const mountFeedback = () =>
    shallowMount(FeedbackPage, {
      global: {
        stubs: {
          FormConsumer: { template: '<div class="form-consumer"><slot name="submit" /></div>' },
          FlotoRichEditor: { template: '<div />' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { uarToken: 'valid-token-123' }
  })

  describe('Step 1: Fetch feedback form on mount', () => {
    it('calls /public/feedback/form with uarToken', async () => {
      Api.get.mockResolvedValueOnce({
        form: { fields: [{ id: 1, type: 'rating' }] },
        request: { id: 1, name: 'REQ-001', subject: 'Test' },
      })
      mountFeedback()
      await nextTick()
      expect(Api.get).toHaveBeenCalledWith('/public/feedback/form', {
        params: { uarToken: 'valid-token-123' },
        notify: false,
      })
    })

    it('initializes loading as true before form loads', async () => {
      Api.get.mockImplementation(() => new Promise(() => {})) // never resolves
      const wrapper = mountFeedback()
      expect(wrapper.vm.loading).toBe(true)
    })
  })

  describe('Step 2: Handle expired link', () => {
    it('sets linkExpired and errorMessage on API error', async () => {
      Api.get.mockRejectedValueOnce({
        response: { data: { userMessage: 'Link has expired' } },
      })
      const wrapper = mountFeedback()
      await nextTick()
      await nextTick()
      expect(wrapper.vm.linkExpired).toBe(true)
      expect(wrapper.vm.errorMessage).toBe('Link has expired')
    })
  })

  describe('Step 3: Submit feedback', () => {
    it('posts to /public/request/feedback with transformed data', async () => {
      Api.get.mockResolvedValueOnce({
        form: { fields: [{ id: 1, type: 'rating' }] },
        request: { id: 1 },
      })
      Api.post.mockResolvedValueOnce({})
      const wrapper = mountFeedback()
      await nextTick()

      // Simulate form submission
      await wrapper.vm.handleSubmit({ rating: 5, comment: 'Great service' })
      expect(Api.post).toHaveBeenCalledWith(
        '/public/request/feedback',
        expect.objectContaining({ _feedbackTransformed: true }),
        expect.objectContaining({ params: { uarToken: 'valid-token-123' } })
      )
    })

    it('sets feedbackSend to true after successful submit', async () => {
      Api.get.mockResolvedValueOnce({ form: { fields: [] }, request: { id: 1 } })
      Api.post.mockResolvedValueOnce({})
      const wrapper = mountFeedback()
      await nextTick()

      await wrapper.vm.handleSubmit({ rating: 5 })
      await nextTick()
      expect(wrapper.vm.feedbackSend).toBe(true)
    })
  })

  describe('Step 4: No uarToken', () => {
    it('does not call API when uarToken is missing', async () => {
      mockRoute.query = {}
      mountFeedback()
      await nextTick()
      // Only fetchTenantPreferences should be called, not the feedback form API
      expect(Api.get).not.toHaveBeenCalledWith('/public/feedback/form', expect.any(Object))
    })
  })

  describe('Full feedback journey', () => {
    it('load form → fill rating → submit → see success message', async () => {
      // 1. Form loads
      Api.get.mockResolvedValueOnce({
        form: { fields: [{ id: 1, type: 'rating', canDelete: false }] },
        request: { id: 1, name: 'REQ-001', subject: 'Help needed', createdAt: 1700000000000 },
      })
      const wrapper = mountFeedback()
      await nextTick()
      expect(wrapper.vm.customFields).toHaveLength(1)
      expect(wrapper.vm.request.name).toBe('REQ-001')

      // 2. User submits feedback
      Api.post.mockResolvedValueOnce({})
      await wrapper.vm.handleSubmit({ rating: 5, comment: 'Excellent' })
      await nextTick()

      // 3. Success state
      expect(wrapper.vm.feedbackSend).toBe(true)
      expect(wrapper.vm.processing).toBe(false)
    })
  })
})
