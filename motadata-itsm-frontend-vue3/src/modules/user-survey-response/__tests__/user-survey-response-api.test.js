import { describe, it, expect, vi, beforeEach } from 'vitest'

const portal = vi.hoisted(() => ({ value: false }))

vi.mock('@api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve({})),
  },
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: () => portal.value,
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
}))

import api from '@api'
import { getPendingSurveyFormApi, savePendingSurveyResponseApi } from '../user-survey-response-api'

describe('user-survey-response-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    portal.value = false
    api.get.mockResolvedValue({})
    api.post.mockResolvedValue({})
  })

  describe('getPendingSurveyFormApi', () => {
    it('requests the survey form on both path variants', async () => {
      await getPendingSurveyFormApi(7)
      expect(api.get).toHaveBeenCalledWith('/user_survey/7/form', { notify: false })

      portal.value = true
      await getPendingSurveyFormApi(7)
      expect(api.get).toHaveBeenCalledWith('/cportal/user_survey/7/form', { notify: false })
    })

    it('returns the response untouched so the page transform is reused', async () => {
      const response = { form: { fields: [] }, userSurvey: {}, requesterName: 'Alice' }
      api.get.mockResolvedValue(response)
      await expect(getPendingSurveyFormApi(7)).resolves.toBe(response)
    })
  })

  describe('savePendingSurveyResponseApi', () => {
    it('posts the payload with an error notification', async () => {
      const payload = { answers: [] }
      await savePendingSurveyResponseApi(7, payload)
      expect(api.post).toHaveBeenCalledWith('/user_survey/7/response', payload, {
        notification: { error: { message: 'error' } },
      })
    })

    it('uses the /cportal path for a portal login', async () => {
      portal.value = true
      await savePendingSurveyResponseApi(7, {})
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/user_survey/7/response',
        {},
        expect.any(Object)
      )
    })
  })
})
