import { describe, it, expect } from 'vitest'
import config from '../config'

describe('auto-assignment config', () => {
  it('has name set to "auto-assignment"', () => {
    expect(config.name).toBe('auto-assignment')
  })

  it('has translationKey set to "auto-assignment-module"', () => {
    expect(config.translationKey).toBe('auto-assignment-module')
  })

  it('has routePrefix set to "auto-assignment"', () => {
    expect(config.routePrefix).toBe('auto-assignment')
  })

  it('has routeNamePrefix set to "admin.auto-assignment"', () => {
    expect(config.routeNamePrefix).toBe('admin.auto-assignment')
  })

  it('has directRoutesAvailable set to false (admin sub-module)', () => {
    expect(config.directRoutesAvailable).toBe(false)
  })

  it('exports exactly the expected properties', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
    expect(Object.keys(config)).toHaveLength(5)
  })
})
