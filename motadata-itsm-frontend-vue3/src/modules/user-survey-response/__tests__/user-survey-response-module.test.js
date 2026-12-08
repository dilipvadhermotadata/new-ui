import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../user-survey-response-routes.js', () => ({
  default: [
    {
      path: '/user-survey-response',
      component: { name: 'MainView', template: '<div />' },
      meta: { moduleName: 'user-survey-response', layout: 'LoginLayout' },
      children: [
        {
          path: '',
          name: 'user-survey-response',
          meta: { public: true },
          component: () => Promise.resolve({ template: '<div />' }),
        },
      ],
    },
  ],
}))

import UserSurveyResponseModule from '../user-survey-response.js'

describe('UserSurveyResponseModule', () => {
  let moduleInstance

  beforeEach(() => {
    moduleInstance = new UserSurveyResponseModule()
  })

  it('is instantiable', () => {
    expect(moduleInstance).toBeDefined()
  })

  it('has name "user-survey-response"', () => {
    expect(moduleInstance.getName()).toBe('user-survey-response')
  })

  it('has config matching user-survey-response config', () => {
    const config = moduleInstance.getConfig()
    expect(config.name).toBe('user-survey-response')
    expect(config.translationKey).toBe('user-survey-response-module')
    expect(config.routePrefix).toBe('user-survey-response')
    expect(config.routeNamePrefix).toBe('user-survey-response')
  })

  it('returns translation key from config', () => {
    expect(moduleInstance.getTranslationKey()).toBe('user-survey-response-module')
  })

  it('returns routePrefix from config', () => {
    expect(moduleInstance.getRoutePrefix()).toBe('user-survey-response')
  })

  it('returns routeNamePrefix from config', () => {
    expect(moduleInstance.getRouteNamePrefix()).toBe('user-survey-response')
  })

  it('has routes set from user-survey-response-routes', () => {
    const routes = moduleInstance.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes.length).toBeGreaterThan(0)
    expect(routes[0].path).toBe('/user-survey-response')
  })

  it('getRoute builds named route without suffix', () => {
    const route = moduleInstance.getRoute()
    expect(route).toEqual({ name: 'user-survey-response' })
  })

  it('getRoute builds named route with suffix', () => {
    const route = moduleInstance.getRoute('view')
    expect(route).toEqual({ name: 'user-survey-response.view' })
  })

  it('getRoute includes additional routeArgs', () => {
    const route = moduleInstance.getRoute('detail', { params: { id: 10 } })
    expect(route).toEqual({ name: 'user-survey-response.detail', params: { id: 10 } })
  })

  it('getDependentTranslationKeys returns undefined (not configured)', () => {
    expect(moduleInstance.getDependentTranslationKeys()).toBeUndefined()
  })

  it('isMergeDependentTranslationKeys returns undefined (not configured)', () => {
    expect(moduleInstance.isMergeDependentTranslationKeys()).toBeUndefined()
  })

  it('translationKey is set from config in constructor', () => {
    // Verify the translationKey property is set directly on instance
    expect(moduleInstance.translationKey).toBe('user-survey-response-module')
  })

  it('accepts custom config override', () => {
    const customConfig = {
      name: 'user-survey-response',
      translationKey: 'custom-key',
      routePrefix: 'user-survey-response',
      routeNamePrefix: 'user-survey-response',
    }
    const customInstance = new UserSurveyResponseModule(customConfig)
    expect(customInstance.getTranslationKey()).toBe('custom-key')
  })
})
