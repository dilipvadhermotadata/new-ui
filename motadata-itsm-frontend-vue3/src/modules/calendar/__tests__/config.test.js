import { describe, it, expect } from 'vitest'
import config from '../config'

describe('calendar config', () => {
  it('exports a config object with name "calendar"', () => {
    expect(config.name).toBe('calendar')
  })

  it('has translationKey set to "calendar-module"', () => {
    expect(config.translationKey).toBe('calendar-module')
  })

  it('has routePrefix set to "calendar"', () => {
    expect(config.routePrefix).toBe('calendar')
  })

  it('has routeNamePrefix set to "calendar"', () => {
    expect(config.routeNamePrefix).toBe('calendar')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('contains all expected keys', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining([
        'name',
        'translationKey',
        'routePrefix',
        'routeNamePrefix',
        'directRoutesAvailable',
      ])
    )
  })

  it('does not contain unexpected keys', () => {
    const expectedKeys = [
      'name',
      'translationKey',
      'routePrefix',
      'routeNamePrefix',
      'directRoutesAvailable',
    ]
    expect(Object.keys(config)).toHaveLength(expectedKeys.length)
  })
})
