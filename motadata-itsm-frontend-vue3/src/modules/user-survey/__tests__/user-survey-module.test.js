import { describe, it, expect, vi } from 'vitest'

vi.mock('@router/lazy-loader', () => ({ default: (loader) => loader }))

import UserSurveyModule from '../user-survey.js'
import BaseModule from '../../baseModules'
import config from '../config'
import routes from '../user-survey-routes'

describe('UserSurveyModule', () => {
  it('extends BaseModule', () => {
    expect(new UserSurveyModule()).toBeInstanceOf(BaseModule)
  })

  it('getName returns user-survey', () => {
    expect(new UserSurveyModule().getName()).toBe('user-survey')
  })

  it('getConfig returns the config object', () => {
    expect(new UserSurveyModule().getConfig()).toBe(config)
  })

  it('getTranslationKey returns user-survey-module', () => {
    expect(new UserSurveyModule().getTranslationKey()).toBe('user-survey-module')
  })

  it('getRoutePrefix returns user-survey', () => {
    expect(new UserSurveyModule().getRoutePrefix()).toBe('user-survey')
  })

  it('getRouteNamePrefix returns user-survey', () => {
    expect(new UserSurveyModule().getRouteNamePrefix()).toBe('user-survey')
  })

  it('getRoutes returns empty array (directRoutesAvailable: false)', () => {
    expect(new UserSurveyModule().getRoutes()).toEqual([])
  })

  it('this.routes holds the raw routes array (used by admin parent)', () => {
    expect(new UserSurveyModule().routes).toBe(routes)
  })

  it('getRoute without suffix returns root named route', () => {
    expect(new UserSurveyModule().getRoute()).toEqual({ name: 'user-survey' })
  })

  it('getRoute with suffix returns prefixed named route', () => {
    expect(new UserSurveyModule().getRoute('list')).toEqual({ name: 'user-survey.list' })
  })
})
