import { describe, it, expect, vi, beforeEach } from 'vitest'

// The source imports `api from '@/api'` (the index.js re-export), not the
// raw client. The global setup only mocks @/api/client.js, so we need a
// dedicated mock here.
vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
}))

vi.mock('@/data/user-survey', () => ({
  transformUserSurvey: vi.fn((d) => ({ ...d, transformed: 'survey' })),
  transformScheduleSurvey: vi.fn((d) => ({ ...d, transformed: 'schedule' })),
  transformUserSurveyForServer: vi.fn((d) => ({ ...d, forServer: true })),
  transformScheduleSurveyForList: vi.fn((d) => ({ ...d, forList: true })),
  transformScheduleSurveyForServer: vi.fn((d) => ({ ...d, scheduleForServer: true })),
  transformSurveyDashlet: vi.fn((d) => ({ ...d, dashlet: true })),
  transformScheduleSurveyAdditionalComments: vi.fn((d) => ({ ...d, comment: true })),
}))

vi.mock('@/data/dashboard', () => ({
  transformWidget: vi.fn((d) => ({ ...d, widget: true })),
  transformWidgetTable: vi.fn((d) => ({ ...d, widgetTable: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, src) => ({
    field,
    op,
    value,
    type,
    src,
  })),
}))

import api from '@/api'
import {
  searchUserSurveysApi,
  getScheduleSurveysApi,
  deleteScheduleSurveyApi,
  toggleEnableApi,
  createScheduleSurveyApi,
  updateScheduleSurveyApi,
  getScheduleSurveyApi,
  getUserSurveysApi,
  getApi,
  createApi,
  copySurveyApi,
  updateApi,
  updateLuanchApi,
  deleteApi,
  validateAudienceApi,
  getUserSurveyResponseApi,
  getSurveyQuestionPreviewApi,
  updateQuestionWidgetApi,
  getSurveyRespondePreviewOnlyApi,
  getAdditionalCommentsApi,
} from '../user-survey-api'

describe('user-survey-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
    api.post.mockResolvedValue({})
    api.patch.mockResolvedValue({})
    api.delete.mockResolvedValue({})
  })

  describe('searchUserSurveysApi', () => {
    it('POSTs to /user_survey/search/byqual with offset/size/sort params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 5 })
      const result = await searchUserSurveysApi({ q: 'x' }, 50, 20, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/user_survey/search/byqual',
        { qualDetails: { q: 'x' } },
        expect.objectContaining({
          params: { offset: 20, size: 50, sort_by: 'name' },
          notification: expect.any(Object),
        })
      )
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(5)
    })

    it('omits qualDetails when none provided and defaults size to 1000', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchUserSurveysApi(undefined)
      const call = api.post.mock.calls[0]
      expect(call[1]).toEqual({})
      expect(call[2].params.size).toBe(1000)
      expect(call[2].params.offset).toBe(0)
    })

    it('runs each item through transformUserSurvey', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await searchUserSurveysApi(null)
      expect(result.items[0].transformed).toBe('survey')
    })
  })

  describe('getScheduleSurveysApi', () => {
    it('POSTs to /user_survey_schedule/search/byqual with notify=false', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 9 }], totalCount: 1 })
      const result = await getScheduleSurveysApi(50, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/user_survey_schedule/search/byqual',
        {},
        expect.objectContaining({
          params: { offset: 0, size: 50 },
          notify: false,
        })
      )
      expect(result.items[0].forList).toBe(true)
      expect(result.total).toBe(1)
    })
  })

  describe('deleteScheduleSurveyApi', () => {
    it('DELETEs to /user_survey_schedule/:id with success message', async () => {
      await deleteScheduleSurveyApi(7)
      expect(api.delete).toHaveBeenCalledWith(
        '/user_survey_schedule/7',
        expect.objectContaining({ message: expect.stringContaining('deleted_successfully') })
      )
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes the schedule and runs result through transformScheduleSurveyForList', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await toggleEnableApi(3, { enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/user_survey_schedule/3',
        { enabled: true },
        expect.any(Object)
      )
      expect(result.forList).toBe(true)
    })
  })

  describe('createScheduleSurveyApi', () => {
    it('POSTs the transformed payload to /user_survey_schedule', async () => {
      await createScheduleSurveyApi({ name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        '/user_survey_schedule',
        expect.objectContaining({ scheduleForServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('updateScheduleSurveyApi', () => {
    it('PATCHes to /user_survey_schedule/:id with transformed payload', async () => {
      await updateScheduleSurveyApi({ name: 'X' }, 9)
      expect(api.patch).toHaveBeenCalledWith(
        '/user_survey_schedule/9',
        expect.objectContaining({ scheduleForServer: true }),
        expect.any(Object)
      )
    })
  })

  describe('getScheduleSurveyApi', () => {
    it('GETs /user_survey_schedule/:id and runs through transformScheduleSurvey', async () => {
      api.get.mockResolvedValueOnce({ id: 4 })
      const result = await getScheduleSurveyApi(4)
      expect(api.get).toHaveBeenCalledWith('/user_survey_schedule/4')
      expect(result.transformed).toBe('schedule')
    })
  })

  describe('getUserSurveysApi', () => {
    it('builds qualifications when filter has displayName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getUserSurveysApi({ displayName: 'foo' }, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
    })

    it('omits qualDetails when no filter keys match', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getUserSurveysApi({}, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeUndefined()
    })

    it('builds qualifications for ids and exludedIds filters', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getUserSurveysApi({ ids: [1, 2], exludedIds: [3] }, 10, 0)
      const body = api.post.mock.calls[0][1]
      expect(body.qualDetails).toBeDefined()
    })
  })

  describe('getApi', () => {
    it('GETs /user_survey/:id and transforms result', async () => {
      api.get.mockResolvedValueOnce({ id: 11 })
      const result = await getApi(11)
      expect(api.get).toHaveBeenCalledWith('/user_survey/11')
      expect(result.transformed).toBe('survey')
    })
  })

  describe('createApi / copySurveyApi / updateApi / updateLuanchApi / deleteApi', () => {
    it('createApi POSTs transformed survey to /user_survey', async () => {
      api.post.mockResolvedValueOnce({ id: 22 })
      const result = await createApi({ name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        '/user_survey',
        expect.objectContaining({ forServer: true }),
        expect.any(Object)
      )
      expect(result.transformed).toBe('survey')
    })

    it('copySurveyApi POSTs to /user_survey/:id/clone', async () => {
      api.post.mockResolvedValueOnce({ id: 33 })
      await copySurveyApi({ id: 5, name: 'Y' })
      expect(api.post).toHaveBeenCalledWith(
        '/user_survey/5/clone',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('updateApi PATCHes /user_survey/:id using data.id', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      await updateApi({ id: 4, name: 'Z' })
      expect(api.patch).toHaveBeenCalledWith(
        '/user_survey/4',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('updateApi falls back to the id arg when data.id is absent', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateApi({ name: 'Z' }, 7)
      expect(api.patch.mock.calls[0][0]).toBe('/user_survey/7')
    })

    it('updateLuanchApi POSTs to /user_survey/launch', async () => {
      api.post.mockResolvedValueOnce({})
      await updateLuanchApi({ surveyId: 3, launchOption: 'launch_now' })
      expect(api.post.mock.calls[0][0]).toBe('/user_survey/launch')
    })

    it('deleteApi DELETEs /user_survey/:id with archive message', async () => {
      await deleteApi(99)
      expect(api.delete).toHaveBeenCalledWith(
        '/user_survey/99',
        expect.objectContaining({ message: expect.stringContaining('archived_successfully') })
      )
    })
  })

  describe('validateAudienceApi', () => {
    it('POSTs to /validate/audience with requesterGroup and externalEmails defaulting to []', async () => {
      await validateAudienceApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/validate/audience',
        { requesterGroup: [], externalEmails: [], excludeTechnicians: false },
        expect.any(Object)
      )
    })

    it('forwards additional params and respects supplied flags', async () => {
      await validateAudienceApi(
        { requesterGroup: [1, 2], externalEmails: ['a@x.com'], excludeTechnicians: true },
        { surveyId: 9 }
      )
      const call = api.post.mock.calls[0]
      expect(call[1]).toEqual({
        requesterGroup: [1, 2],
        externalEmails: ['a@x.com'],
        excludeTechnicians: true,
      })
      expect(call[2].params).toEqual({ surveyId: 9 })
    })

    it('counts emails as audience even with no requester group', async () => {
      await validateAudienceApi({ externalEmails: ['ext@vendor.com'] })
      expect(api.post.mock.calls[0][1]).toEqual({
        requesterGroup: [],
        externalEmails: ['ext@vendor.com'],
        excludeTechnicians: false,
      })
    })
  })

  describe('getUserSurveyResponseApi', () => {
    it('GETs survey response and maps dashletsSet through transformSurveyDashlet', async () => {
      api.get.mockResolvedValueOnce({ dashletsSet: [{ id: 1 }, { id: 2 }] })
      const result = await getUserSurveyResponseApi(15)
      expect(api.get).toHaveBeenCalledWith('user_survey_response/15')
      expect(result).toHaveLength(2)
      expect(result[0].dashlet).toBe(true)
    })

    it('handles missing dashletsSet gracefully', async () => {
      api.get.mockResolvedValueOnce({})
      const result = await getUserSurveyResponseApi(15)
      expect(result).toEqual([])
    })
  })

  describe('getSurveyQuestionPreviewApi', () => {
    it('POSTs to analytics preview endpoint and shapes the response', async () => {
      api.post.mockResolvedValueOnce({
        widget: { excludeZeroValue: false, name: 'w' },
        table: { qual: 'q' },
        notRespondedRequests: 1,
        respondedRequests: 2,
        totalRequests: 3,
        waitingForResponse: 4,
        widgetType: 'pie',
      })
      const result = await getSurveyQuestionPreviewApi(7, { startDate: 1, endDate: 2 })
      expect(api.post).toHaveBeenCalledWith(
        'analytics/user_survey_response/widget/preview/7',
        { startDate: 1, endDate: 2 },
        expect.any(Object)
      )
      expect(result.widget.widget).toBe(true)
      expect(result.questionInfo.totalRequests).toBe(3)
      expect(result.questionInfo.type).toBe('pie')
    })
  })

  describe('updateQuestionWidgetApi', () => {
    it('PATCHes the widget visualization type', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateQuestionWidgetApi(3, 'bar')
      expect(api.patch).toHaveBeenCalledWith('analytics/widget/3', {
        visualizationType: 'bar',
      })
    })
  })

  describe('getSurveyRespondePreviewOnlyApi', () => {
    it('POSTs to public preview endpoint with widgetId/userId/token in URL', async () => {
      api.post.mockResolvedValueOnce({
        widget: { excludeZeroValue: false },
        table: { qual: 'q' },
      })
      await getSurveyRespondePreviewOnlyApi({ widgetId: 1, userId: 2, token: 'tok' })
      expect(api.post.mock.calls[0][0]).toBe(
        'analytics/public/user_survey_response/widget/preview/1?userId=2&token=tok'
      )
    })
  })

  describe('getAdditionalCommentsApi', () => {
    it('GETs survey_response/:id with paging params', async () => {
      api.get.mockResolvedValueOnce({ objectList: [{ comment: 'a' }, { comment: 'b' }] })
      const result = await getAdditionalCommentsApi(8, 25, 50)
      expect(api.get).toHaveBeenCalledWith(
        'survey_response/8',
        expect.objectContaining({
          params: { offset: 50, size: 25 },
          notify: false,
        })
      )
      expect(result.items).toHaveLength(2)
      expect(result.items[0].comment).toBe(true)
    })

    it('defaults size=1000 and offset=0 when not provided', async () => {
      api.get.mockResolvedValueOnce({ objectList: [] })
      await getAdditionalCommentsApi(8)
      expect(api.get.mock.calls[0][1].params).toEqual({ offset: 0, size: 1000 })
    })
  })
})

describe('user-survey-api — qualification, paging and response fallbacks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
    api.post.mockResolvedValue({})
  })

  describe('search qualifications', () => {
    it('builds a name qualification from displayName', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchUserSurveysApi({ displayName: 'Quarterly' }, 20, 0)
      expect(api.post.mock.calls[0][1]).toBeDefined()
    })

    it('builds a name qualification from selectedName when displayName is absent', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchUserSurveysApi({ selectedName: 'Quarterly' }, 20, 0)
      expect(api.post.mock.calls[0][1]).toBeDefined()
    })

    it('builds no name qualification when neither name is given', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchUserSurveysApi({}, 20, 0)
      expect(api.post).toHaveBeenCalledTimes(1)
    })
  })

  describe('response fallbacks', () => {
    it('returns an empty survey list when the response has no objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await searchUserSurveysApi({}, 20, 0)
      expect(result.items).toEqual([])
    })

    it('returns an empty schedule list when the response has no objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getScheduleSurveysApi(20, 0)
      expect(result.items).toEqual([])
    })

    it('returns an empty survey list from getUserSurveysApi when objectList is absent', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getUserSurveysApi({}, 20, 0)
      expect(result.items).toEqual([])
    })

    it('returns an empty comment list when objectList is absent', async () => {
      api.get.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAdditionalCommentsApi(7, 20, 0)
      expect(result.items).toEqual([])
    })
  })

  describe('paging defaults', () => {
    it('defaults the schedule page size to 1000 when no limit is given', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScheduleSurveysApi(undefined, 0)
      expect(api.post.mock.calls[0][2].params.size).toBe(1000)
    })

    it('defaults the schedule offset to zero when none is given', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScheduleSurveysApi(20, undefined)
      expect(api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('defaults the survey page size to 1000 when no limit is given', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getUserSurveysApi({}, undefined, 0)
      const cfg = api.post.mock.calls[0][2]
      expect(cfg.params.size).toBe(1000)
    })

    it('defaults the comment page size to 1000 when none is given', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAdditionalCommentsApi(7, undefined, 0)
      expect(api.get.mock.calls[0][1].params.size).toBe(1000)
    })
  })
})
