import { describe, it, expect } from 'vitest'
import config from '../config'

describe('auth config', () => {
  it('has name set to "auth"', () => {
    expect(config.name).toBe('auth')
  })

  it('has translationKey set to "auth-module"', () => {
    expect(config.translationKey).toBe('auth-module')
  })

  it('has routePrefix set to empty string', () => {
    expect(config.routePrefix).toBe('')
  })

  it('has routeNamePrefix set to "auth"', () => {
    expect(config.routeNamePrefix).toBe('auth')
  })

  it('exports exactly the expected properties', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining(['name', 'translationKey', 'routePrefix', 'routeNamePrefix'])
    )
    expect(Object.keys(config)).toHaveLength(4)
  })
})
