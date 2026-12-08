import { describe, it, expect } from 'vitest'
import config from '../config'

describe('email-notification config', () => {
  it('exports name "email-notification"', () => {
    expect(config.name).toBe('email-notification')
  })

  it('has translationKey "email-notification-module"', () => {
    expect(config.translationKey).toBe('email-notification-module')
  })

  it('has routePrefix "email-notification"', () => {
    expect(config.routePrefix).toBe('email-notification')
  })

  it('has admin-scoped routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.email-notification')
  })

  it('has directRoutesAvailable false (admin-only mounting)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('contains exactly the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      [
        'directRoutesAvailable',
        'name',
        'routeNamePrefix',
        'routePrefix',
        'translationKey',
      ].sort()
    )
  })
})
