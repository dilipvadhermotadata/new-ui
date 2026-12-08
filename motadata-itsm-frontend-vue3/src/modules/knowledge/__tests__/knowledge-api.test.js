import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@data/knowledge', () => ({
  transformKnowledgeForServer: vi.fn((d) => ({ server: true, ...d })),
  transformKnowledge: vi.fn((d) => ({ transformed: true, ...d })),
  transformKnowledgeForList: vi.fn((d) => ({ listItem: true, ...d })),
  transformKbReviewSchedule: vi.fn((d) => ({ schedule: true, ...d })),
  transformKbReviewScheduleForServer: vi.fn((d) => ({ scheduleServer: true, ...d })),
}))

vi.mock('@data/search', () => ({
  transformKeywordCriteriaForServer: vi.fn((kw) => ({ keyword: kw })),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((p, op, v, t) => ({ p, op, v, t })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
}))

vi.mock('@ui', () => ({
  errorToast: vi.fn(),
}))

import {
  searchKnowledgeApi,
  readKnowledgeApi,
  getKnowledgeApi,
  updateKnowledgeApi,
  removeKnowledgeApi,
  knowledgeAnalyticsApi,
  createKnowledgeApi,
  registerKnowledgeFeedbackApi,
  removeKnowledgeFeedbackApi,
  restoreKnowledgeApi,
  relatedKnowledgeForInsertKBApi,
  relatedKnowledgeForCreateTicketApi,
  relatedKnowledgeApi,
  getKbReviewScheduleApi,
  createKbReviewScheduleApi,
  updateKbReviewScheduleApi,
  toggleKbReviewScheduleApi,
  deleteKbReviewScheduleApi,
} from '../knowledge-api'

vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('searchKnowledgeApi', () => {
  it('POSTs to /knowledge/search/byqual with paging defaults', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchKnowledgeApi(null, [], 25, 50)
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/search/byqual',
      {},
      { params: { offset: 50, size: 25 }, notify: false }
    )
  })

  it('uses /public prefix when qualFactors.public is true', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchKnowledgeApi({ public: true }, [], 10, 0)
    expect(api.post.mock.calls[0][0]).toBe('/public/knowledge/search/byqual')
  })

  it('builds folderId qualification when qualFactors.folderId is set', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchKnowledgeApi({ folderId: 99 }, [], 10, 0)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toEqual({
      p: 'knowledge.folderId',
      op: 'equal',
      v: 99,
      t: 'integer',
    })
  })

  it('merges caller qualifications with folder qualification', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    const callerQual = { custom: true }
    await searchKnowledgeApi({ folderId: 1 }, [callerQual], 10, 0)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat).toHaveLength(2)
    expect(body.qualDetails.flat[0]).toBe(callerQual)
  })

  it('defaults size to 1000 when limit is undefined', async () => {
    api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
    await searchKnowledgeApi(null, [])
    expect(api.post.mock.calls[0][2].params.size).toBe(1000)
  })

  it('returns transformed items and total', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [{ id: 1 }, { id: 2 }],
      totalCount: 2,
    })
    const result = await searchKnowledgeApi(null, [], 10, 0)
    expect(result.total).toBe(2)
    expect(result.items).toEqual([
      { listItem: true, id: 1 },
      { listItem: true, id: 2 },
    ])
  })

  it('returns empty items when objectList is missing', async () => {
    api.post.mockResolvedValueOnce({ totalCount: 0 })
    const result = await searchKnowledgeApi(null, [], 10, 0)
    expect(result.items).toEqual([])
  })
})

describe('readKnowledgeApi', () => {
  it('GETs /knowledge/read/:id (private)', async () => {
    api.get.mockResolvedValueOnce({ id: 5 })
    const result = await readKnowledgeApi(5)
    expect(api.get).toHaveBeenCalledWith('/knowledge/read/5')
    expect(result.transformed).toBe(true)
  })

  it('GETs /public/knowledge/read/:id when isPublicApi is true', async () => {
    api.get.mockResolvedValueOnce({ id: 5 })
    await readKnowledgeApi(5, true)
    expect(api.get).toHaveBeenCalledWith('/public/knowledge/read/5')
  })
})

describe('getKnowledgeApi', () => {
  it('GETs /knowledge/:id and transforms', async () => {
    api.get.mockResolvedValueOnce({ id: 7 })
    const result = await getKnowledgeApi(7)
    expect(api.get).toHaveBeenCalledWith('/knowledge/7')
    expect(result.transformed).toBe(true)
  })

  it('uses /cportal, never /public, on the portal even before login resolves', async () => {
    const auth = await import('@/utils/auth')
    auth.isLoggedIn.mockReturnValueOnce(false)
    auth.isPortalLogin.mockReturnValue(true)
    api.get.mockResolvedValueOnce({ id: 7 })
    await getKnowledgeApi(7)
    auth.isPortalLogin.mockReturnValue(false)
    expect(api.get).toHaveBeenCalledWith('/cportal/knowledge/7')
  })
})

describe('updateKnowledgeApi', () => {
  it('PATCHes /knowledge/:id with transformed payload', async () => {
    api.patch.mockResolvedValueOnce({ id: 9 })
    await updateKnowledgeApi({ id: 9, name: 'X' })
    expect(api.patch).toHaveBeenCalledWith(
      '/knowledge/9',
      expect.objectContaining({ server: true, id: 9, name: 'X' }),
      expect.objectContaining({ message: 'updated_successfully' })
    )
  })
})

describe('removeKnowledgeApi', () => {
  it('DELETEs /knowledge/:id with success message', async () => {
    api.delete.mockResolvedValueOnce({ id: 3 })
    await removeKnowledgeApi(3)
    expect(api.delete).toHaveBeenCalledWith(
      '/knowledge/3',
      expect.objectContaining({ message: 'deleted_successfully' })
    )
  })
})

describe('knowledgeAnalyticsApi', () => {
  it('GETs /knowledge/analytic and returns the three lists', async () => {
    api.get.mockResolvedValueOnce({
      mostRead: [{ id: 1 }],
      mostHelpful: [{ id: 2 }],
      mostSearchKeyword: ['kw'],
    })
    const result = await knowledgeAnalyticsApi()
    expect(api.get.mock.calls[0][0]).toBe('/knowledge/analytic')
    expect(result).toEqual({
      mostRead: [{ id: 1 }],
      mostHelpful: [{ id: 2 }],
      mostSearchKeyword: ['kw'],
    })
  })

  it('uses /public prefix when publicApi is true', async () => {
    api.get.mockResolvedValueOnce({})
    await knowledgeAnalyticsApi(true)
    expect(api.get.mock.calls[0][0]).toBe('/public/knowledge/analytic')
  })

  it('returns empty arrays when fields are missing', async () => {
    api.get.mockResolvedValueOnce({})
    const result = await knowledgeAnalyticsApi()
    expect(result).toEqual({
      mostRead: [],
      mostHelpful: [],
      mostSearchKeyword: [],
    })
  })
})

describe('createKnowledgeApi', () => {
  it('POSTs /knowledge with transformed payload and success message', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    await createKnowledgeApi({ name: 'X' })
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge',
      expect.objectContaining({ server: true, name: 'X' }),
      expect.objectContaining({ message: 'created_successfully' })
    )
  })
})

describe('registerKnowledgeFeedbackApi', () => {
  it('POSTs to /knowledge/:id/feedback with helpful flag', async () => {
    api.post.mockResolvedValueOnce({})
    await registerKnowledgeFeedbackApi(5, true)
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/5/feedback',
      { helpful: true },
      { notify: false }
    )
  })

  it('uses /cportal, never /public, on the portal even before login resolves', async () => {
    const auth = await import('@/utils/auth')
    auth.isLoggedIn.mockReturnValueOnce(false)
    auth.isPortalLogin.mockReturnValue(true)
    api.post.mockResolvedValueOnce({})
    await registerKnowledgeFeedbackApi(5, false)
    auth.isPortalLogin.mockReturnValue(false)
    expect(api.post.mock.calls[0][0]).toBe('/cportal/knowledge/5/feedback')
  })

  it('catches errors and shows a toast', async () => {
    const { errorToast } = await import('@ui')
    api.post.mockRejectedValueOnce({ response: { data: { userMessage: 'oops' } } })
    await registerKnowledgeFeedbackApi(5, true)
    expect(errorToast).toHaveBeenCalledWith('oops')
  })

  it('catches errors with no response payload without throwing', async () => {
    api.post.mockRejectedValueOnce(new Error('network'))
    await expect(registerKnowledgeFeedbackApi(5, true)).resolves.toBeUndefined()
  })
})

describe('removeKnowledgeFeedbackApi', () => {
  it('DELETEs /knowledge/:id/feedback', async () => {
    api.delete.mockResolvedValueOnce({})
    await removeKnowledgeFeedbackApi(5)
    expect(api.delete).toHaveBeenCalledWith('/knowledge/5/feedback', { notify: false })
  })

  it('uses /cportal, never /public, on the portal even before login resolves', async () => {
    const auth = await import('@/utils/auth')
    auth.isLoggedIn.mockReturnValueOnce(false)
    auth.isPortalLogin.mockReturnValue(true)
    api.delete.mockResolvedValueOnce({})
    await removeKnowledgeFeedbackApi(5)
    auth.isPortalLogin.mockReturnValue(false)
    expect(api.delete.mock.calls[0][0]).toBe('/cportal/knowledge/5/feedback')
  })
})

describe('restoreKnowledgeApi', () => {
  it('POSTs to /knowledge/:id/restore with folderId', async () => {
    api.post.mockResolvedValueOnce({})
    await restoreKnowledgeApi(7, 99)
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/7/restore',
      { folderId: 99 },
      { notify: true }
    )
  })
})

describe('relatedKnowledgeForInsertKBApi', () => {
  it('POSTs with kbId qualification when kbId is provided', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
    await relatedKnowledgeForInsertKBApi({ kbId: 42 }, 0, 5)
    expect(api.post.mock.calls[0][0]).toBe('/knowledge/showRelated/search/byqual')
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toMatchObject({ p: 'id', op: 'in', v: [42] })
  })

  it('POSTs with keyword criteria when no kbId', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeForInsertKBApi({ keyword: 'foo' }, 0, 5)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat[0]).toEqual({ keyword: ['foo'] })
  })

  it('uses /cportal on the portal', async () => {
    const auth = await import('@/utils/auth')
    auth.isPortalLogin.mockReturnValue(true)
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeForInsertKBApi({ keyword: 'x' }, 0, 5)
    auth.isPortalLogin.mockReturnValue(false)
    expect(api.post.mock.calls[0][0]).toBe('/cportal/knowledge/showRelated/search/byqual')
  })

  it('defaults size to 10 when limit is undefined', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeForInsertKBApi({ keyword: 'x' }, 0)
    expect(api.post.mock.calls[0][2].params.size).toBe(10)
  })

  it('returns transformed items and a total derived from objectList length', async () => {
    api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }] })
    const result = await relatedKnowledgeForInsertKBApi({ keyword: 'x' }, 0, 10)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })
})

describe('relatedKnowledgeForCreateTicketApi', () => {
  it('POSTs to /knowledge/:moduleName/smartsuggest with subject + description', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeForCreateTicketApi(
      false,
      'request',
      { subjectText: 'subj', descriptionText: 'desc' },
      0,
      5
    )
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/request/smartsuggest',
      { subject: 'subj', description: 'desc' },
      { params: { offset: 0, size: 5 }, notify: false }
    )
  })

  it('uses /public prefix when publicApi is true', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeForCreateTicketApi(
      true,
      'request',
      { subjectText: 's', descriptionText: 'd' },
      0,
      5
    )
    expect(api.post.mock.calls[0][0]).toBe('/public/knowledge/request/smartsuggest')
  })

  it('defaults size to 10 when limit is undefined', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeForCreateTicketApi(false, 'request', {
      subjectText: 's',
      descriptionText: 'd',
    })
    expect(api.post.mock.calls[0][2].params.size).toBe(10)
  })
})

describe('relatedKnowledgeApi', () => {
  it('POSTs with keyword + criteria quals', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeApi('foo', { quals: [{ extra: 1 }] }, 5, 0)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat).toHaveLength(2)
    expect(body.qualDetails.flat[0]).toEqual({ keyword: ['foo'] })
    expect(body.qualDetails.flat[1]).toEqual({ extra: 1 })
  })

  it('handles missing criterias', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeApi('foo', null, 5, 0)
    const body = api.post.mock.calls[0][1]
    expect(body.qualDetails.flat).toHaveLength(1)
  })

  it('defaults size to 1000 when limit is undefined', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await relatedKnowledgeApi('foo', null)
    expect(api.post.mock.calls[0][2].params.size).toBe(1000)
  })
})

describe('review schedule APIs', () => {
  it('getKbReviewScheduleApi GETs /:id/reviewSchedule', async () => {
    api.get.mockResolvedValueOnce({ id: 1 })
    await getKbReviewScheduleApi(1)
    expect(api.get).toHaveBeenCalledWith('/1/reviewSchedule', { notify: false })
  })

  it('createKbReviewScheduleApi POSTs transformed payload', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    await createKbReviewScheduleApi(1, { every: 'week' })
    expect(api.post).toHaveBeenCalledWith(
      '/1/reviewSchedule',
      expect.objectContaining({ scheduleServer: true, every: 'week' }),
      expect.objectContaining({ message: 'created_successfully' })
    )
  })

  it('updateKbReviewScheduleApi PATCHes transformed payload', async () => {
    api.patch.mockResolvedValueOnce({ id: 1 })
    await updateKbReviewScheduleApi(1, { every: 'month' })
    expect(api.patch).toHaveBeenCalledWith(
      '/1/reviewSchedule',
      expect.objectContaining({ scheduleServer: true }),
      expect.objectContaining({ message: 'updated_successfully' })
    )
  })

  it('toggleKbReviewScheduleApi PATCHes only the disabled flag', async () => {
    api.patch.mockResolvedValueOnce({})
    await toggleKbReviewScheduleApi(1, { disabled: true })
    expect(api.patch).toHaveBeenCalledWith(
      '/1/reviewSchedule',
      { disabled: true },
      expect.objectContaining({ message: 'updated_successfully' })
    )
  })

  it('deleteKbReviewScheduleApi DELETEs the schedule', async () => {
    api.delete.mockResolvedValueOnce({})
    await deleteKbReviewScheduleApi(1)
    expect(api.delete).toHaveBeenCalledWith(
      '/1/reviewSchedule',
      expect.objectContaining({ message: 'deleted_successfully' })
    )
  })
})
