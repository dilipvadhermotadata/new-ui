import { describe, it, expect } from 'vitest'
import config from '../config.js'

describe('my-team config', () => {
  it('exports an object', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('has name set to "my-team"', () => {
    expect(config.name).toBe('my-team')
  })

  it('has translationKey set to "my-team-module"', () => {
    expect(config.translationKey).toBe('my-team-module')
  })

  it('has routePrefix set to "my-team"', () => {
    expect(config.routePrefix).toBe('my-team')
  })

  it('has routeNamePrefix set to "my-team"', () => {
    expect(config.routeNamePrefix).toBe('my-team')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('contains exactly the expected keys', () => {
    const expectedKeys = [
      'name',
      'translationKey',
      'routePrefix',
      'routeNamePrefix',
      'directRoutesAvailable',
    ]
    expect(Object.keys(config).sort()).toEqual(expectedKeys.sort())
  })
})
