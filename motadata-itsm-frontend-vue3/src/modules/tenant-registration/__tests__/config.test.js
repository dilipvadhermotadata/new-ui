import { describe, it, expect } from 'vitest'
import config from '../config'

describe('tenant-registration config', () => {
  it('has name set to "tenant-registration"', () => {
    expect(config.name).toBe('tenant-registration')
  })

  it('has translationKey set to "tenant-registration-module"', () => {
    expect(config.translationKey).toBe('tenant-registration-module')
  })

  it('has routePrefix set to empty string', () => {
    expect(config.routePrefix).toBe('')
  })

  it('has routeNamePrefix set to "tenant-registration"', () => {
    expect(config.routeNamePrefix).toBe('tenant-registration')
  })

  it('has directRoutesAvailable set to true', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('exports exactly the expected properties', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
    expect(Object.keys(config)).toHaveLength(5)
  })
})
