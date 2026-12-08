import { describe, it, expect } from 'vitest'
import config from '../config'

describe('user-sessions config', () => {
  it('exports name "user-sessions"', () => {
    expect(config.name).toBe('user-sessions')
  })

  it('has translationKey "user-sessions-module"', () => {
    expect(config.translationKey).toBe('user-sessions-module')
  })

  it('has routePrefix "user-sessions"', () => {
    expect(config.routePrefix).toBe('user-sessions')
  })

  it('has routeNamePrefix "user-sessions" (top-level module, no admin prefix)', () => {
    expect(config.routeNamePrefix).toBe('user-sessions')
  })

  it('has directRoutesAvailable true (top-level mounting)', () => {
    expect(config.directRoutesAvailable).toBe(true)
  })

  it('contains exactly the expected keys', () => {
    expect(Object.keys(config).sort()).toEqual(
      ['directRoutesAvailable', 'name', 'routeNamePrefix', 'routePrefix', 'translationKey'].sort()
    )
  })
})
