import { describe, it, expect } from 'vitest'
import config from '../config'

describe('user-survey config', () => {
  it('exposes the module name', () => {
    expect(config.name).toBe('user-survey')
  })

  it('exposes a translationKey for i18n', () => {
    expect(config.translationKey).toBe('user-survey-module')
  })

  it('exposes route prefixes', () => {
    expect(config.routePrefix).toBe('user-survey')
    expect(config.routeNamePrefix).toBe('user-survey')
  })

  it('marks directRoutesAvailable as false (admin module navigation)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('all string fields are non-empty', () => {
    ;['name', 'translationKey', 'routePrefix', 'routeNamePrefix'].forEach((k) => {
      expect(typeof config[k]).toBe('string')
      expect(config[k].length).toBeGreaterThan(0)
    })
  })
})
