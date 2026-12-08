import { describe, it, expect } from 'vitest'
import config from '../config'

describe('business-service config', () => {
  it('exports an object with the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
  })

  it('name is "business-service"', () => {
    expect(config.name).toBe('business-service')
  })

  it('translationKey is "business-service-module"', () => {
    expect(config.translationKey).toBe('business-service-module')
  })

  it('routePrefix is "business-service"', () => {
    expect(config.routePrefix).toBe('business-service')
  })

  it('routeNamePrefix is "business-service"', () => {
    expect(config.routeNamePrefix).toBe('business-service')
  })

  it('directRoutesAvailable is false (admin child module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })
})
