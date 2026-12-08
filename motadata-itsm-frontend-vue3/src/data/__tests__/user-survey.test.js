import { describe, it, expect, vi } from 'vitest'

vi.mock('@data/report', () => ({
  transformFlotoSchedule: vi.fn((s) => ({ frequency: 'daily', ...s })),
  tranformFlotoScheduleForServer: vi.fn((s) => ({ type: 'FlotoDailyScheduleRest', ...s })),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  transformSurveyDashlet,
  transformUserSurvey,
  transformSurveyResponseForServer,
  transformUserSurveyForServer,
  transformScheduleSurveyForServer,
  transformScheduleSurvey,
  transformScheduleSurveyForList,
  transformScheduleSurveyAdditionalComments,
} from '@data/user-survey'

describe('user-survey.js', () => {
  describe('transformSurveyDashlet', () => {
    it('transforms survey dashlet', () => {
      const result = transformSurveyDashlet({
        dashLets: 1,
        type: 'chart',
        visualizationType: 'PIE',
      })
      expect(result.id).toBe(1)
      expect(result.i).toBe('mock-guid')
      expect(result.type).toBe('chart')
      expect(result.visulizationType).toBe('pie')
    })
  })

  describe('transformUserSurvey', () => {
    it('transforms user survey', () => {
      const result = transformUserSurvey({
        id: 1,
        name: 'SUR-001',
        displayName: 'Survey 1',
        description: 'desc',
        surveyStatus: 'active',
        surveyStartDate: 1000,
        surveyEndDate: 2000,
        totalAudience: 100,
        owner: 5,
        removed: false,
        createdTime: 3000,
        updatedTime: 4000,
        createdById: 10,
        fieldValueDetails: { 123: 'val' },
      })
      expect(result.id).toBe(1)
      expect(result.subject).toBe('Survey 1')
      expect(result.archived).toBe(false)
      expect(result.createdAt).toBe(3000)
      expect(result[123]).toBe('val')
    })

    it('handles missing fieldValueDetails', () => {
      const result = transformUserSurvey({ id: 1 })
      expect(result.fieldValueDetails).toEqual({})
    })

    it('carries both audience channels through', () => {
      const result = transformUserSurvey({
        id: 1,
        requesterGroup: [7, 8],
        externalEmails: ['a@x.com', 'ext@vendor.com'],
      })
      expect(result.requesterGroup).toEqual([7, 8])
      expect(result.externalEmails).toEqual(['a@x.com', 'ext@vendor.com'])
    })
  })

  describe('transformSurveyResponseForServer', () => {
    it('handles survey with additionalComments', () => {
      const result = transformSurveyResponseForServer({
        additionalComments: 'comment',
        name: 'response',
      })
      expect(result.additionalComments).toBe('comment')
      expect(result.name).toBe('response')
    })

    it('creates fieldValueDetails for numeric keys when none exist', () => {
      const input = {}
      input['123'] = 'answer1'
      const result = transformSurveyResponseForServer(input)
      expect(result.fieldValueDetails['123']).toBe('answer1')
    })
  })

  describe('transformUserSurveyForServer', () => {
    it('moves numeric keys to fieldValueDetails', () => {
      const result = transformUserSurveyForServer({
        fieldValueDetails: { existing: 'val' },
        name: 'Survey',
        123: 'custom',
      })
      expect(result.fieldValueDetails[123]).toBe('custom')
      expect(result.name).toBe('Survey')
    })

    it('sets empty description when present', () => {
      const result = transformUserSurveyForServer({
        description: '',
      })
      expect(result.description).toBe('')
    })
  })

  describe('transformScheduleSurveyForServer', () => {
    it('transforms with schedule', () => {
      const result = transformScheduleSurveyForServer({
        status: 'active',
        displayName: 'Survey 1',
        description: 'desc',
        flotoSchedule: { frequency: 'daily' },
        validityDays: 30,
        owner: 5,
      })
      expect(result.surveyScheduleStatus).toBe('active')
      expect(result.displayName).toBe('Survey 1')
      expect(result.flotoSchedule).toBeDefined()
    })

    it('transforms without schedule', () => {
      const result = transformScheduleSurveyForServer({
        status: 'active',
        displayName: 'Survey 1',
      })
      expect(result.surveyScheduleStatus).toBe('active')
      expect(result.flotoSchedule).toBeUndefined()
    })

    it.each([
      ['with schedule', { flotoSchedule: { frequency: 'daily' } }],
      ['without schedule', {}],
    ])('sends externalEmails to the server %s', (_label, extra) => {
      const result = transformScheduleSurveyForServer({
        status: 'active',
        requesterGroup: [7],
        externalEmails: ['a@x.com'],
        ...extra,
      })
      expect(result.externalEmails).toEqual(['a@x.com'])
    })
  })

  describe('transformScheduleSurvey', () => {
    it('transforms schedule survey', () => {
      const result = transformScheduleSurvey({
        id: 1,
        displayName: 'Survey 1',
        name: 'SUR-001',
        surveyScheduleStatus: 'active',
        owner: 5,
        flotoSchedule: { type: 'FlotoDailyScheduleRest' },
      })
      expect(result.id).toBe(1)
      expect(result.surveyStatus).toBe('active')
      expect(result.flotoSchedule).toBeDefined()
    })

    it('reads externalEmails back for the edit form', () => {
      const result = transformScheduleSurvey({
        id: 1,
        requesterGroup: [7],
        externalEmails: ['a@x.com'],
        flotoSchedule: { type: 'FlotoDailyScheduleRest' },
      })
      expect(result.externalEmails).toEqual(['a@x.com'])
    })
  })

  describe('transformScheduleSurveyForList', () => {
    it('transforms for list', () => {
      const result = transformScheduleSurveyForList({
        id: 1,
        displayName: 'Survey 1',
        name: 'SUR-001',
        surveyScheduleStatus: 'active',
        disabled: false,
        nextFireTime: 1000,
        lastFiredTime: 2000,
        flotoSchedule: { type: 'FlotoDailyScheduleRest' },
      })
      expect(result.surveyStatus).toBe('active')
      expect(result.enabled).toBe(true)
      expect(result.nextFireTime).toBe(1000)
    })

    it('reads externalEmails back for the list row', () => {
      const result = transformScheduleSurveyForList({
        id: 1,
        externalEmails: ['a@x.com'],
        flotoSchedule: { type: 'FlotoDailyScheduleRest' },
      })
      expect(result.externalEmails).toEqual(['a@x.com'])
    })
  })

  describe('transformScheduleSurveyAdditionalComments', () => {
    it('transforms additional comments', () => {
      const result = transformScheduleSurveyAdditionalComments({
        id: 1,
        userId: 5,
        additionalComments: 'Great survey!',
      })
      expect(result.id).toBe(1)
      expect(result.userId).toBe(5)
      expect(result.additionalComments).toBe('Great survey!')
    })

    it('keeps externalEmail for respondents without a user account', () => {
      const result = transformScheduleSurveyAdditionalComments({
        id: 2,
        userId: 0,
        externalEmail: 'smit.nakrani@motadata.com',
        additionalComments: 'faaaaa',
      })
      expect(result.externalEmail).toBe('smit.nakrani@motadata.com')
    })
  })
})
