import { describe, it, expect } from 'vitest'
import config from '../config'

describe('user-survey-response config', () => {
  it('exposes the expected module name', () => {
    expect(config.name).toBe('user-survey-response')
  })

  it('exposes a translationKey used by i18n', () => {
    expect(config.translationKey).toBe('user-survey-response-module')
  })

  it('exposes a routePrefix used to build URLs', () => {
    expect(config.routePrefix).toBe('user-survey-response')
  })

  it('exposes a routeNamePrefix used by named routes', () => {
    expect(config.routeNamePrefix).toBe('user-survey-response')
  })

  it('all exposed values are strings (no accidental nullish)', () => {
    expect(typeof config.name).toBe('string')
    expect(typeof config.translationKey).toBe('string')
    expect(typeof config.routePrefix).toBe('string')
    expect(typeof config.routeNamePrefix).toBe('string')
  })
})
