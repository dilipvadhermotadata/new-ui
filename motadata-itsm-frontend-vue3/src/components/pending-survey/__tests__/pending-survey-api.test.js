import { describe, it, expect, vi, beforeEach } from 'vitest'

const portal = vi.hoisted(() => ({ value: false }))

vi.mock('@api', () => ({
  default: {
    post: vi.fn(() => Promise.resolve({})),
  },
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: () => portal.value,
}))

import api from '@api'
import { getPendingSurveysApi } from '../pending-survey-api'

describe('pending-survey-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    portal.value = false
    api.post.mockResolvedValue({})
  })

  it('searches by qual on the technician path when not a portal login', async () => {
    await getPendingSurveysApi()
    expect(api.post).toHaveBeenCalledWith(
      '/user_survey/pending/search/byqual',
      {},
      expect.any(Object)
    )
  })

  it('searches by qual on the /cportal path for a portal login', async () => {
    portal.value = true
    await getPendingSurveysApi()
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/user_survey/pending/search/byqual',
      {},
      expect.any(Object)
    )
  })

  it('sends offset/size and suppresses the error toast', async () => {
    await getPendingSurveysApi()
    expect(api.post).toHaveBeenCalledWith(
      '/user_survey/pending/search/byqual',
      {},
      { params: { offset: 0, size: 50 }, notify: false }
    )
  })

  it('maps the server row through transformPendingSurvey', async () => {
    api.post.mockResolvedValue({
      objectList: [{ surveyId: 11, displayName: 'Q3 Feedback', surveyEndDate: 1700000000000 }],
      totalCount: 1,
    })
    await expect(getPendingSurveysApi()).resolves.toEqual({
      items: [{ id: 11, name: 'Q3 Feedback', surveyEndDate: 1700000000000 }],
      total: 1,
    })
  })

  it('falls back to an empty list and a zero count', async () => {
    api.post.mockResolvedValue({})
    await expect(getPendingSurveysApi()).resolves.toEqual({ items: [], total: 0 })
  })
})
