import { describe, it, expect } from 'vitest'
import config from '../config'

describe('event-notifications config', () => {
  it('exports name "event-notifications"', () => {
    expect(config.name).toBe('event-notifications')
  })

  it('has translationKey "event-notifications-module"', () => {
    expect(config.translationKey).toBe('event-notifications-module')
  })

  it('has routePrefix "event-notifications"', () => {
    expect(config.routePrefix).toBe('event-notifications')
  })

  it('has admin-scoped routeNamePrefix', () => {
    expect(config.routeNamePrefix).toBe('admin.event-notifications')
  })

  it('has directRoutesAvailable false', () => {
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
